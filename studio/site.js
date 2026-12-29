const $=s=>document.querySelector(s);
const all=s=>[...document.querySelectorAll(s)];
const dialog=$('#player'), video=$('#player video'), cards=all('.project');
let current;
function playFilm(card,offset=0){
  current=card;
  $('.retry').hidden=true;
  all('.frame video').forEach(v=>v.pause());
  const title=card?card.querySelector('.title').textContent:'Studio showreel';
  $('#film').textContent=title;
  $('.nextFilm').setAttribute('aria-label','Next film');
  video.setAttribute('aria-label',title);
  video.poster=card?card.querySelector('img').src:'../assets/reel-poster.webp';
  video.src='../assets/'+(card?.dataset.src||'reel')+'.mp4';
  if(offset)video.currentTime=offset;
  if(!dialog.open)dialog.showModal();
  video.play().catch(()=>video.focus());
}
$('.cover').onclick=()=>playFilm(null);
$('.nextFilm').onclick=()=>{
  const list=all('.project:not([hidden])');
  playFilm(list[(list.indexOf(current)+1)%list.length]);
};
dialog.onclose=()=>{video.pause();video.removeAttribute('src');video.load()};
video.onerror=()=>{if(dialog.open && video.hasAttribute('src'))$('.retry').hidden=false};
$('.retry').onclick=()=>playFilm(current);
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
cards.forEach(card=>{
  card.onclick=()=>playFilm(card);
  const preview=card.querySelector('video');
  let previewDelay;
  card.onpointerenter=e=>{
    if(e.pointerType!=='mouse'||matchMedia('(prefers-reduced-motion: reduce)').matches||dialog.open)return;
    if(navigator.connection?.saveData)return;
    clearTimeout(previewDelay);
    previewDelay=setTimeout(()=>{
     if(!card.matches(':hover')||card.hidden||document.querySelector('dialog[open]'))return;
     if(!preview.src)preview.src='../assets/'+card.dataset.src+'.mp4';
    preview.muted=true;
     preview.play().catch(()=>{});
    },260);
  };
  preview.onplaying=()=>{if(card.matches(':hover')&&!dialog.open)preview.classList.add('live');else preview.pause()};
  card.onpointerleave=()=>{clearTimeout(previewDelay);preview.pause();preview.classList.remove('live')};
});
const brief=$('#brief'), form=$('#steps'), fields=$('#fields'), cal=$('#calendar');
const questions=[
  ['What’s your name?','Your full name'],
  ['Where can we see your product?','Product URL or company name'],
  ['What kind of video do you need?',['Product launch video','Feature reveal','Animated product demo','SaaS explainer','Launch teaser','Help me choose']],
  ['When do you need it?',['Within 2 weeks','In 2–4 weeks','In 1–2 months','I’m flexible']],
  ['What’s your budget?',['$0–$500','$500–$1,000','$1,000–$1,500','$1,500–$2,000','$2,000–$3,000','$3,000–$4,000','$4,000–$5,000','$5,000+']]
];
const answers=['','','','',''];
let step=0;

function book(){
  const [name,site,type,deadline,budget]=answers;
  const url=new URL('https://cal.com/veronix/30min');
  const summary=[site,'Project: '+type,'Timeline: '+deadline,'Budget: '+budget+' USD'].join('\n');
  url.searchParams.set('name',name);
  url.searchParams.set('link',summary);
  url.searchParams.set('What-type-of-content-do-you-need','Other');
  $('#calendar a').href=url.href;
  $('#summary').textContent=name+' · '+site+'\n'+type+' · '+deadline+' · '+budget+' USD';
  window.open(url.href,'_blank','noopener,noreferrer');
  brief.setAttribute('aria-label','Book your 30-minute call');
  brief.removeAttribute('aria-labelledby');
  $('#calendar h2').focus();
}
function render(){
  brief.scrollTop=0;
  $('.meter').style.width=(step===5?100:(step+1)*20)+'%';
  form.hidden=step===5;
  cal.hidden=!form.hidden;
  if(step===5)return book();
  brief.removeAttribute('aria-label');
  brief.setAttribute('aria-labelledby','question');
  
  const [q,options]=questions[step];
  $('#question').textContent=q;
  $('#count').textContent='PROJECT BRIEF   /   0'+(step+1)+' OF 05';
  $('#hint').textContent=step===4?'USD · Your answers will open in Cal.com. Complete the booking there to send us your brief.':step===1?'No website yet? A company name works too.':'';
  $('.advance').textContent=step===4?'Choose a time →':'Continue →';
  $('#steps .back').hidden=step===0;
  fields.replaceChildren();
  if(Array.isArray(options)){
    fields.className='options';
    options.forEach((option,i)=>{
      const label=document.createElement('label');
      const input=document.createElement('input');
      input.type='radio';input.name='answer';input.value=option;input.required=true;
      input.checked=answers[step]===option;
      input.onchange=()=>answers[step]=option;
      label.append(input,option);fields.append(label);
    });
    $('#question').focus({preventScroll:true});
  }else{
    fields.className='';
    const input=document.createElement('input');
    Object.assign(input,{type:'text',name:'answer',required:true,maxLength:step?160:80,placeholder:options,value:answers[step],autocomplete:step?'off':'name'});
    input.setAttribute('aria-labelledby','question');
    input.oninput=()=>{input.setCustomValidity('');answers[step]=input.value};
    fields.append(input);input.focus();
  }
  if(!reduced.matches)form.animate([{opacity:.65},{opacity:1}],{duration:150,easing:'ease-out'});
}
form.onsubmit=e=>{
  e.preventDefault();
  const value=(new FormData(form).get('answer')||'').trim();
  if(!value){const input=fields.firstChild;input.setCustomValidity('Enter a few words to continue.');input.reportValidity();return}
  answers[step++]=value;
  render();
};
all('.start').forEach(b=>b.onclick=()=>{step=0;answers[2]=b.dataset.kind||'';toggle(false);brief.showModal();render()});
all('.back').forEach(b=>b.onclick=()=>{step=Math.max(0,step-1);render()});
$('.exit').onclick=()=>brief.close();
brief.onclose=()=>{$('#calendar a').removeAttribute('href');answers.fill('');$('#summary').textContent='';fields.replaceChildren()};

const menu=$('.menu'),nav=$('#navigation'),header=$('header');
function toggle(open){
 nav.classList.toggle('open',open);
 $('main').inert=open;
 $('footer').inert=open;
 if(!open)showServices(false);
 else nav.scrollTop=0;
 menu.setAttribute('aria-expanded',String(open));
 menu.setAttribute('aria-label',open?'Close menu':'Menu');
 header.classList.toggle('menuOpen',open);
}
menu.onclick=e=>{
 const open=!nav.classList.contains('open');
 toggle(open);
 if(open && !e.detail)nav.querySelector('a').focus({preventScroll:true});
};
document.addEventListener('click',e=>{if(!menu.contains(e.target)&&!serviceTrigger.contains(e.target))toggle(false)});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&nav.classList.contains('open')){toggle(false);menu.focus()}
});
header.addEventListener('focusout',e=>{if(e.relatedTarget && !header.contains(e.relatedTarget))toggle(false)});
matchMedia('(min-width:861px)').addEventListener('change',()=>toggle(false));
$('.watch').onclick=()=>playFilm(null);
$('.sort select').onchange=e=>{
 const mode=e.target.value;
 $('.projects').append(...[...cards].sort((a,b)=>mode==='featured'?a.dataset.order-b.dataset.order:
   (a.dataset.time-b.dataset.time)*(mode==='long'?-1:1)));
 fadeGallery();
};
all('[data-project]').forEach(b=>b.onclick=()=>playFilm(cards.find(c=>c.dataset.src===b.dataset.project)));
const chapters=all('.chapter button'),scenes=all('.art img');
function chooseChapter(i){
 $('.stepControls span').textContent='0'+(i+1)+' / 04';
 chapters.forEach((b,k)=>{
   b.setAttribute('aria-expanded',String(k===i));
   document.getElementById(b.getAttribute('aria-controls')).hidden=k!==i;
   scenes[k].classList.toggle('active',i===k);
 });
}
chapters.forEach((button,i)=>{
 button.onclick=()=>{chooseChapter(i)};
 button.onkeydown=e=>{
   if(!['ArrowUp','ArrowDown'].includes(e.key))return;
   e.preventDefault();
   const next=(i+(e.key==='ArrowUp'?-1:1)+chapters.length)%chapters.length;
   chapters[next].focus();chooseChapter(next);
 };
});
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function fadeGallery(){
 if(!reduced.matches) $('.projects').animate([{opacity:.68},{opacity:1}],{duration:155,easing:'ease-out'});
}
const destinations=all('nav > a').map(link=>({link,section:$(link.hash)}));
let framePending=false,previousLink;
function paintPage(){
 framePending=false;
 const y=Math.max(0,scrollY);
 if(y>96 || y<52)header.classList.toggle('scrolled',y>96);
 let active=null;
 for(const {link,section} of destinations){
  const rect=section.getBoundingClientRect();
  if(rect.top<=innerHeight*.35 && rect.bottom>innerHeight*.35)active=link;
 }
 if(active!==previousLink){
  previousLink?.removeAttribute('aria-current');
  active?.setAttribute('aria-current','location');
  previousLink=active;
 }

}
function schedulePaint(){
 if(!framePending){framePending=true;requestAnimationFrame(paintPage)}
}
addEventListener('scroll',schedulePaint,{passive:true});
addEventListener('resize',schedulePaint);
reduced.addEventListener('change',schedulePaint);
paintPage();

document.addEventListener('visibilitychange',()=>{if(document.hidden)all('video').forEach(v=>v.pause())});


 // Keep the page edge transparent across light and dark sections.
if (window.ResizeObserver && CSS.supports('selector(:has(*))') && CSS.supports('mix-blend-mode','difference')) {
 const hint=document.createElement('div'), page=document.documentElement;
 hint.className='scroll-hint';
 hint.setAttribute('aria-hidden','true');
 document.body.append(hint);
 const fine=matchMedia('(pointer:fine) and (forced-colors:none)');
 let ratio=0, drag=null;
 function positionHint(){
  if(ratio)hint.style.transform='translateY('+(Math.max(0,scrollY)*ratio)+'px)';
 }
 function sizeHint(){
  page.classList.toggle('has-hint',fine.matches);
  const height=page.clientHeight, range=page.scrollHeight-height;
  hint.hidden=!fine.matches || range<=0;
  const length=Math.max(36,height*height/page.scrollHeight);
  ratio=hint.hidden?0:(height-length)/range;
  hint.style.height=length+'px';
  positionHint();
 }
 hint.addEventListener('pointerdown',e=>{
  if(e.button!==0 || !ratio || !e.isPrimary)return;
  hint.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,y:e.clientY,top:scrollY};
 });
 hint.addEventListener('pointermove',e=>{
  if(drag?.id===e.pointerId && ratio)scrollTo({top:drag.top+(e.clientY-drag.y)/ratio,behavior:'instant'});
 });
 hint.addEventListener('lostpointercapture',()=>{drag=null});
 fine.addEventListener('change',sizeHint);
 addEventListener('resize',sizeHint);
 addEventListener('scroll',positionHint,{passive:true});
 new ResizeObserver(sizeHint).observe(document.body);
 sizeHint();
}

function selectPanel(buttons,panels,index){
 buttons.forEach((button,i)=>{
  button.setAttribute('aria-pressed',String(i===index));
  panels[i].hidden=i!==index;
 });
}
for(const [selector,panels] of [['.choices button','.formatPanel'],['.filmstrip button','.note']]){
 const group=all(selector),items=all(panels);
 group.forEach((button,i)=>button.onclick=()=>selectPanel(group,items,i));
}
all('[data-seek]').forEach(b=>b.onclick=()=>playFilm(cards.find(c=>c.dataset.src==='claude'),Number(b.dataset.seek)));
const guide=$('#guide'),guideTitle=$('#guideTitle');
if(location.protocol==='file:'){
 const link=$('#saveGuide');
 link.target='_blank';
 link.textContent='Open printable guide ↗';
 link.removeAttribute('download');
}
all('[data-guide]').forEach(button=>button.onclick=()=>{
 const articles=all('#guide article');
 const article=articles[Number(button.dataset.guide)];
 articles.forEach(item=>item.hidden=item!==article);
 guideTitle.textContent=button.querySelector('strong').textContent;
 $('#guideStage').textContent=article.dataset.stage;
 $('#saveGuide').href='../assets/'+button.dataset.file;
 guide.showModal();guide.scrollTop=0;guideTitle.focus({preventScroll:true});
});

// Service navigation
const serviceTrigger=$('.serviceTrigger'),services=$('.serviceMenu');
const desktopNav=matchMedia('(min-width:861px)');
function showServices(open){
 services.classList.toggle('expanded',open);
 serviceTrigger.setAttribute('aria-expanded',String(open));
}
services.onpointerenter=e=>{if(desktopNav.matches && e.pointerType==='mouse')showServices(true)};
services.onpointerleave=()=>{if(!$('#serviceLinks').contains(document.activeElement))showServices(false)};
services.onfocusout=e=>{if(!services.contains(e.relatedTarget))showServices(false)};
serviceTrigger.onclick=e=>{
 showServices(e.detail&&e.pointerType==='mouse'?true:!services.classList.contains('expanded'));
};
services.onkeydown=e=>{
 if(!desktopNav.matches)return;
 if(e.key==='Escape'){showServices(false);serviceTrigger.focus()}
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){
  e.preventDefault();showServices(true);
  const links=all('#serviceLinks a'),i=links.indexOf(document.activeElement);
  links[(i+(e.key==='ArrowDown'?1:-1)+links.length)%links.length].focus();
 }
};
all('[data-format]').forEach(a=>a.onclick=()=>selectPanel(all('.choices button'),all('.formatPanel'),Number(a.dataset.format)));

all('[data-open]').forEach(b=>b.onclick=()=>all('[data-guide]')[Number(b.dataset.open)].click());
const filterButtons=all('.filters button');
filterButtons.forEach((button,i)=>button.onclick=()=>{
 filterButtons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
 for(const card of cards){
  card.hidden=i!==0 && card.dataset.kind!==button.textContent;
  if(card.hidden)card.querySelector('video').pause();
 }
 fadeGallery();
});
all('.caseToggle').forEach(b=>b.onclick=()=>{
 const panel=document.getElementById(b.getAttribute('aria-controls'));
 panel.hidden=!panel.hidden;
 b.setAttribute('aria-expanded',String(!panel.hidden));
 b.firstChild.textContent=panel.hidden?'Read case study ':'Close story ';
});

all('.stepControls button').forEach((control,i)=>{
 control.onclick=()=>{
  const index=chapters.findIndex(ch=>ch.getAttribute('aria-expanded')==='true');
  chooseChapter((index+(i?1:-1)+chapters.length)%chapters.length);
 };
});

// Featured films are manually selected. A still is loaded until the visitor presses Play.
const featured=['school','muse','claude','uber','mcp','offer'].map(id=>cards.find(c=>c.dataset.src===id));
let featureIndex=0;
const feature=$('.feature');
feature.onclick=()=>playFilm(featured[featureIndex]);
function showFeature(change){
 featureIndex=(featureIndex+change+featured.length)%featured.length;
 const card=featured[featureIndex], title=card.querySelector('.title').textContent;
 feature.querySelector('img').src=card.querySelector('img').src;
 feature.setAttribute('aria-label','Play '+title);
 $('.featureText b').textContent=title;
 $('.featureText small').textContent=card.querySelector('.category').textContent+'   /   '+card.querySelector('.stamp').textContent.trim();
 $('.featureNav span').textContent='0'+(featureIndex+1)+' / 06';
}
all('.featureNav button').forEach((b,i)=>b.onclick=()=>showFeature(i?1:-1));
$('.spotlight').onkeydown=e=>{
 if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();showFeature(e.key==='ArrowLeft'?-1:1)}
};
let touchStart;
feature.addEventListener('touchstart',e=>{touchStart=e.touches[0]},{passive:true});
feature.addEventListener('touchend',e=>{
 if(!touchStart)return;
 const end=e.changedTouches[0],dx=end.clientX-touchStart.clientX,dy=end.clientY-touchStart.clientY;
 if(Math.abs(dx)>55 && Math.abs(dx)>Math.abs(dy)*1.8){if(e.cancelable)e.preventDefault();showFeature(dx>0?-1:1)}
 touchStart=null;
},{passive:false});
