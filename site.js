const $=s=>document.querySelector(s);
const all=s=>[...document.querySelectorAll(s)];
const dialog=$('#player'), video=$('#player video'), cards=all('.project');
let current;
function playFilm(card){
  current=card;
  $('.retry').hidden=true;
  all('.frame video').forEach(v=>v.pause());
  const title=card?card.querySelector('.title').textContent:'Studio showreel';
  $('#film').textContent=title;
  $('.nextFilm').setAttribute('aria-label','Next film');
  video.setAttribute('aria-label',title);
  video.poster=card?card.querySelector('img').src:$('.hero picture img').currentSrc;
  video.src='assets/'+(card?.dataset.src||'reel')+'.mp4';
  if(!dialog.open)dialog.showModal();
  video.play().catch(()=>video.focus());
}
$('.cover').onclick=()=>playFilm(null);
$('.nextFilm').onclick=()=>{
  const list=all('.project');
  playFilm(list[(list.indexOf(current)+1)%list.length]);
};
dialog.onclose=()=>{video.pause();video.removeAttribute('src');video.load()};
video.onerror=()=>{if(dialog.open && video.hasAttribute('src'))$('.retry').hidden=false};
$('.retry').onclick=()=>playFilm(current);
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
cards.forEach(card=>{
  card.onclick=()=>playFilm(card);
  const preview=card.querySelector('video');
  card.onpointerenter=e=>{
    if(e.pointerType!=='mouse'||matchMedia('(prefers-reduced-motion: reduce)').matches||dialog.open)return;
    if(!preview.src)preview.src='assets/'+card.dataset.src+'.mp4';
    preview.muted=true;
    preview.play().catch(()=>{});
  };
  preview.onplaying=()=>{if(card.matches(':hover')&&!dialog.open)preview.classList.add('live');else preview.pause()};
  card.onpointerleave=()=>{preview.pause();preview.classList.remove('live')};
});
const brief=$('#brief'), form=$('#steps'), fields=$('#fields'), cal=$('#calendar');
const questions=[
  ['What’s your name?','Your full name'],
  ['Where can we find your brand?','Website or @socialhandle'],
  ['What are we making?',['Launch film','Product demo','Short-form reels','Meta ads','YouTube videos','Something else']],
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
  url.searchParams.set('What-type-of-content-do-you-need',['Short-form reels','Meta ads','YouTube videos'].includes(type)?type:'Other');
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
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)form.animate([{opacity:0,filter:'blur(5px)',transform:'translateY(14px)'},{opacity:1,filter:'blur(0)',transform:'none'}],{duration:320,easing:'cubic-bezier(.18,.8,.3,1.18)'});
}
form.onsubmit=e=>{
  e.preventDefault();
  const value=(new FormData(form).get('answer')||'').trim();
  if(!value){const input=fields.firstChild;input.setCustomValidity('Enter a few words to continue.');input.reportValidity();return}
  answers[step++]=value;
  render();
};
all('.start').forEach(b=>b.onclick=()=>{step=0;toggle(false);brief.showModal();render()});
all('.back').forEach(b=>b.onclick=()=>{step=Math.max(0,step-1);render()});
$('.exit').onclick=()=>brief.close();
brief.onclose=()=>{$('#calendar a').removeAttribute('href');answers.fill('');$('#summary').textContent='';fields.replaceChildren()};

const menu = document.querySelector(".menu");
const nav = document.querySelector("nav");
function toggle(open) {
  nav.classList.toggle("open",open);
  menu.setAttribute("aria-expanded",String(open));
  menu.textContent = open ? "Close" : "Menu";
}
menu.onclick = () => toggle(!nav.classList.contains("open"));
document.addEventListener("click", e => {
  if (e.target !== menu) toggle(false);
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && nav.classList.contains("open")) {
    toggle(false);
    menu.focus();
  }
});


const reduced=matchMedia('(prefers-reduced-motion: reduce)');
if(!reduced.matches && 'IntersectionObserver' in window){
  const reveal=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(!entry.isIntersecting)continue;
      const el=entry.target;
      reveal.unobserve(el);
      if(!reduced.matches)el.animate([
        {opacity:0,transform:'translateY(22px) scale(.985)',filter:'blur(7px)'},
        {opacity:1,transform:'none',filter:'blur(0)'}
      ],{duration:560,easing:'cubic-bezier(.19,1,.35,1)'});
    }
  },{threshold:.04});
  all('.project,article,.split h2,#studio>div,details,footer h2').forEach(el=>reveal.observe(el));
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)all('video').forEach(v=>v.pause());
});

const siteHeader=$('header');
const trackHeader=()=>siteHeader.classList.toggle('scrolled',scrollY>24);
addEventListener('scroll',trackHeader,{passive:true});
trackHeader();
matchMedia('(min-width:761px)').addEventListener('change',()=>toggle(false));

$('.sort select').onchange=e=>{
 const mode=e.target.value;
 const duration=c=>Number(c.querySelector('.stamp').textContent.split(':').pop());
 const sorted=[...cards].sort((a,b)=>mode==='featured'?a.dataset.order-b.dataset.order:
   (duration(a)-duration(b))*(mode==='long'?-1:1));
 $('.projects').append(...sorted);
};
all('[data-project]').forEach(b=>b.onclick=()=>playFilm(cards.find(c=>c.dataset.src===b.dataset.project)));
