const $=s=>document.querySelector(s);
const all=s=>[...document.querySelectorAll(s)];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const saveData=navigator.connection?.saveData;

/* ---------- Shared by every page: player, project brief, blur filters ---------- */
document.body.insertAdjacentHTML('beforeend',`
<svg width="0" height="0" style="position:absolute" aria-hidden="true">
<symbol id="i-play" viewBox="0 0 20 20"><path d="M6 4.1c0-1.1 1.2-1.8 2.1-1.2l8.2 5.9c.8.6.8 1.8 0 2.4l-8.2 5.9c-.9.6-2.1 0-2.1-1.2z" fill="currentColor"/></symbol>
<symbol id="i-pause" viewBox="0 0 20 20"><rect x="4.5" y="3.5" width="4" height="13" rx="1.4" fill="currentColor"/><rect x="11.5" y="3.5" width="4" height="13" rx="1.4" fill="currentColor"/></symbol>
<symbol id="i-muted" viewBox="0 0 20 20"><path d="M3 7.6h2.6L10 4v12l-4.4-3.6H3z" fill="currentColor"/><path d="M13 8l4 4m0-4l-4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></symbol>
<symbol id="i-sound" viewBox="0 0 20 20"><path d="M3 7.6h2.6L10 4v12l-4.4-3.6H3z" fill="currentColor"/><path d="M12.8 7.4a3.7 3.7 0 0 1 0 5.2M15 5.2a6.8 6.8 0 0 1 0 9.6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></symbol>
<symbol id="i-expand" viewBox="0 0 20 20"><path d="M11.8 3.8h4.4v4.4M16 4l-4.8 4.8M8.2 16.2H3.8v-4.4M4 16l4.8-4.8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></symbol>
<symbol id="i-shrink" viewBox="0 0 20 20"><path d="M15.8 8.4h-4.2V4.2M11.8 8.2l4.6-4.6M4.2 11.6h4.2v4.2M8.2 11.8l-4.6 4.6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></symbol>
<filter id="mbx" x="-40%" width="180%"><feGaussianBlur stdDeviation="0 0"/></filter></svg>
<dialog id="player" aria-labelledby="videoTitle"><div class="cinema">
  <div class="playerBar"><b id="videoTitle" aria-live="polite"></b><button class="nextvideo">Next video</button><form method="dialog"><button aria-label="Close video">×</button></form></div>
  <div class="screen film"><video playsinline preload="none"></video><button class="btn retry" hidden>Retry playback</button></div>
</div></dialog>
<dialog id="brief" aria-labelledby="question">
  <div class="meter"></div>
  <div class="briefTop"><span class="brand"><span class="mark"></span><span class="word"><img src="assets/wordmark.png" alt="Made by Human"></span></span><button class="exit" aria-label="Close project form">×</button></div>
  <form id="steps"><div id="count"></div><h2 id="question" tabindex="-1"></h2><div id="fields" role="group" aria-labelledby="question"></div><p id="hint"></p>
    <div class="actions"><button class="back" type="button">Back</button><button class="btn go advance">Continue</button></div></form>
  <div id="calendar" hidden>
    <div class="calHead"><div><div id="callTitle">30-minute video call</div><h2 tabindex="-1">Pick a time to talk.</h2></div><button class="back">Edit answers</button></div>
    <div class="calBox"><div class="calWait"><span class="mark"></span><p>Loading the calendar</p></div><div id="cal"></div></div>
  </div>
</dialog>`);

/* ---------- The logo, alive ----------
   Angle, distance and size of the six dots, measured on the logo file. A dot that
   moves round the ring takes the size of the place it reaches, so the ring reads as
   a tilted orbit: large in front, small behind. At rest it is exactly the logo. */
const LOGO=[[19.6,110,30],[80,88,48],[176,105,38],[228,108,34],[279,88,23],[332,97,19]];
// Dots move from one logo position to the next, so they keep the logo's spacing and never touch.
function onRing(place){
  place=(place%6+6)%6;
  const i=Math.floor(place), t=place-i, s=t*t*(3-2*t)*.35+t*.65, p=LOGO[i], q=LOGO[(i+1)%6];
  const turn=(q[0]-p[0]+360)%360;
  return [(p[0]+turn*s)*Math.PI/180, p[1]+(q[1]-p[1])*s, p[2]+(q[2]-p[2])*s];
}
function drawMark(el,turn){
  if(!el.children.length)for(let i=0;i<6;i++)el.append(document.createElement('i'));
  const k=(el.clientWidth||24)/290;
  for(let i=0;i<6;i++){
    const [a,far,size]=onRing(i+turn/60);
    el.children[i].style.transform=`translate(${(149+Math.cos(a)*far)*k}px,${(119+Math.sin(a)*far)*k}px) translate(-50%,-50%) scale(${size/48})`;
  }
}
all('.mark').forEach(el=>drawMark(el,0));

/* ---------- Hero: clouds drift, the engine burns, stars flicker ---------- */
(function sky(){
  const canvas=$('.pic canvas'), picture=$('.pic img');
  if(!canvas||reduced.matches||saveData)return;
  const gl=canvas.getContext('webgl',{antialias:false,alpha:false,powerPreference:'low-power'});
  if(!gl)return;
  const vertex='attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
  const fragment=`precision highp float;varying vec2 v;
  uniform sampler2D img;uniform vec2 res,size,look;uniform float t,focus,sink,zoom;
  float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){
    float push=1.02+.05*(.5-.5*cos(t*.07));
    float k=max(res.x/size.x,res.y/size.y)*push*zoom;
    vec2 seen=res/(size*k);
    vec2 u=vec2(focus,.62)*(1.-seen)+v*seen;
    u.y-=sink;                       // phones: lower the horizon, leave sky for the words
    float above=smoothstep(.0,.12,u.y+(1.-step(.001,sink)));
    // How far below the horizon this pixel is: 0 in space, 1 on the planet.
    float d=u.x-.562;
    float earth=smoothstep(.02,.16,u.y-(.668+.21*d*d));
    u+=look*mix(.0035,.0015,earth);
    float a=fract(t*.05),b=fract(a+.5);
    vec2 flow=vec2(.016,-.005)*earth;
    vec3 c=mix(texture2D(img,u+flow*(a-.5)).rgb,texture2D(img,u+flow*(b-.5)).rgb,abs(a*2.-1.));
    // The exhaust trail, from the nozzle down to the sunrise.
    float along=(u.y-.459)/.211;
    float axis=mix(.7885,.7476,clamp(along,0.,1.));
    float plume=smoothstep(-.02,.06,along)*(1.-smoothstep(.75,1.,along))*exp(-pow((u.x-axis)/.013,2.));
    if(plume>.01){
      float w=sin(u.y*230.-t*7.)*.0011+sin(u.y*97.-t*4.3)*.0009;
      c=mix(c,texture2D(img,u+vec2(w,-.002*sin(t*5.+u.y*60.))).rgb,plume);
      c*=1.+plume*.22*sin(u.y*120.-t*11.);
    }
    vec2 g=(u-vec2(.788,.462))*vec2(size.x/size.y,1.);
    c+=vec3(1.,.66,.36)*exp(-length(g)*60.)*(.34+.12*sin(t*19.)+.08*sin(t*31.));
    vec2 s=(u-vec2(.785,.681))*vec2(size.x/size.y,1.);
    c+=vec3(.45,.68,1.)*exp(-length(s*vec2(.55,1.4))*7.)*(.10+.07*sin(t*.8));
    float star=smoothstep(.16,.5,dot(c,vec3(.333)))*(1.-smoothstep(.36,.5,u.y))*step(abs(u.x-.79),1.);
    c*=1.+star*.7*sin(t*1.7+hash(floor(u*90.))*40.);
    c=mix(vec3(.004,.008,.016),c,above);
    c+=(hash(gl_FragCoord.xy+fract(t)*91.)-.5)*.022;
    gl_FragColor=vec4(c,1.);
  }`;
  const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);return s};
  const program=gl.createProgram();
  gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));
  gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))return;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const corner=gl.getAttribLocation(program,'p');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner,2,gl.FLOAT,false,0,0);
  const at=n=>gl.getUniformLocation(program,n);
  let on=false, look=[0,0], aim=[0,0];
  function size(){
    const d=Math.min(devicePixelRatio||1,1.5);
    canvas.width=canvas.clientWidth*d;canvas.height=canvas.clientHeight*d;
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.uniform2f(at('res'),canvas.width,canvas.height);
    gl.uniform1f(at('focus'),parseFloat(getComputedStyle(picture).objectPosition)/100);
    const style=getComputedStyle(picture.parentElement);
    const zoom=parseFloat(style.getPropertyValue('--zoom'))||1, card=$('.reelCard');
    let sink=parseFloat(style.getPropertyValue('--sink'))||0;
    if(card?.offsetWidth){                        // phones: put the engine on the card's top edge
      const seen=1/(1.045*zoom), edge=(card.offsetTop-6)/canvas.clientHeight;
      sink=edge*seen+.62*(1-seen)-.459;
    }
    gl.uniform1f(at('sink'),Math.max(.002,sink)*(card?.offsetWidth||sink?1:0));
    gl.uniform1f(at('zoom'),zoom);
  }
  function frame(now){
    if(!on)return;
    look=look.map((v,i)=>v+(aim[i]-v)*.04);
    gl.uniform2f(at('look'),look[0],look[1]);
    gl.uniform1f(at('t'),now/1000%3600);
    gl.drawArrays(gl.TRIANGLES,0,3);
    requestAnimationFrame(frame);
  }
  picture.decode().then(()=>{
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    for(const [k,v] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,picture);
    gl.uniform2f(at('size'),picture.naturalWidth,picture.naturalHeight);
    size();
    addEventListener('resize',size);
    $('.hero').addEventListener('pointermove',e=>{if(e.pointerType==='mouse')aim=[e.clientX/innerWidth*2-1,e.clientY/innerHeight*2-1]});
    new IntersectionObserver(([e])=>{
      const was=on;on=e.isIntersecting;
      if(on&&!was)requestAnimationFrame(frame);
    }).observe(canvas);
    canvas.classList.add('live');
  }).catch(()=>{});   // the still picture stays underneath
})();

/* ---------- Scroll ---------- */
const header=$('header'), hero=$('.hero');
const tint=$('meta[name=theme-color]'), bands=all('main>section,footer');
const links=all('nav a').map(link=>({link,section:document.getElementById(link.hash.slice(1))})).filter(l=>l.section);
let queued=false;
function paint(){
  queued=false;
  const y=Math.max(0,scrollY);
  header.classList.toggle('float',y>(hero?innerHeight*.12:40));
  // The phone's status bar takes the colour of whatever is under it.
  const top=bands.find(b=>b.getBoundingClientRect().bottom>44);
  const night=!!top?.classList.contains('dark');
  header.classList.toggle('night',night);
  if(tint)tint.content=night?'#010204':'#fafafa';
  let here=null;
  for(const l of links)if(l.section.getBoundingClientRect().top<innerHeight*.45)here=l;
  if(here&&here.section.getBoundingClientRect().bottom<innerHeight*.3)here=null;
  for(const l of links)if(l===here)l.link.setAttribute('aria-current','location');else l.link.removeAttribute('aria-current');
  if(hero&&!reduced.matches&&y<innerHeight)hero.style.setProperty('--drop',y*.22+'px');
}
addEventListener('scroll',()=>{if(!queued){queued=true;requestAnimationFrame(paint)}},{passive:true});
paint();

/* ---------- Scrollbar: faint, only there while you scroll, still draggable ---------- */
if(matchMedia('(hover: hover)').matches){
  const thread=document.createElement('div'), root=document.documentElement;
  let away, grab=null;
  thread.className='thread';
  thread.setAttribute('aria-hidden','true');
  document.body.append(thread);
  const size=()=>Math.max(44,innerHeight*innerHeight/root.scrollHeight);
  const place=()=>{
    const room=root.scrollHeight-innerHeight;
    thread.hidden=room<4;
    thread.style.height=size()+'px';
    thread.style.transform=`translateY(${Math.min(1,Math.max(0,scrollY/room))*(innerHeight-size())}px)`;
  };
  addEventListener('scroll',()=>{
    place();thread.classList.add('on');
    clearTimeout(away);away=setTimeout(()=>thread.classList.remove('on'),700);
  },{passive:true});
  addEventListener('resize',place);
  thread.onpointerdown=e=>{
    if(e.button)return;
    e.preventDefault();thread.setPointerCapture(e.pointerId);thread.classList.add('held');
    grab={y:e.clientY,from:scrollY};
  };
  thread.onpointermove=e=>{
    if(grab)scrollTo({top:grab.from+(e.clientY-grab.y)*(root.scrollHeight-innerHeight)/(innerHeight-size()),behavior:'instant'});
  };
  thread.onpointerup=thread.onpointercancel=()=>{grab=null;thread.classList.remove('held')};
  place();
}

const arrive=new IntersectionObserver(entries=>entries.forEach(e=>{
  if(e.isIntersecting){e.target.classList.add('in');arrive.unobserve(e.target)}
}),{rootMargin:'0px 0px -8% 0px'});
all('.head,.project,.workEnd,.wall,.study>div,.steps h2,#reach p,.questions>div,#contact h2,#contact p,#contact .btn,.caseTop>*,.caseFilm,.chapter').forEach(el=>{
  el.classList.add('up');
  arrive.observe(el);
});

/* ---------- Work: filter, hover preview, player ---------- */
const cards=all('.project'), dialog=$('#player'), video=$('#player video');
function layout(){
  const columns=innerWidth>1000?3:2;
  const shown=cards.filter(c=>!c.hidden);
  shown.forEach((c,i)=>{c.classList.toggle('first',i%columns===0);c.style.setProperty('--d',i%columns*.08+'s')});
}
/* Phones: the cards are a row to swipe, with dots under it */
const row=$('.projects')||document.createElement('div'), dots=document.createElement('div');
dots.className='dots';
if(row.parentNode)row.after(dots);
function drawDots(){
  dots.replaceChildren(...cards.filter(c=>!c.hidden).map(card=>{
    const dot=document.createElement('button');
    dot.setAttribute('aria-label','Show '+card.querySelector('b').textContent);
    dot.onclick=()=>row.scrollTo({left:card.offsetLeft-row.offsetLeft-20,behavior:reduced.matches?'auto':'smooth'});
    return dot;
  }));
  markDot();
}
function markDot(){
  const shown=cards.filter(c=>!c.hidden), edge=row.getBoundingClientRect();
  let at=0, best=1e9;
  shown.forEach((c,i)=>{const off=Math.abs(c.getBoundingClientRect().left-edge.left-20);if(off<best){best=off;at=i}});
  if(row.scrollLeft+row.clientWidth>row.scrollWidth-4&&row.scrollLeft>0)at=shown.length-1;
  [...dots.children].forEach((d,i)=>{if(i===at)d.setAttribute('aria-current','true');else d.removeAttribute('aria-current')});
}
row.addEventListener('scroll',()=>requestAnimationFrame(markDot),{passive:true});
drawDots();
layout();
addEventListener('resize',layout);
const filter=$('.filter'), blurX=$('#mbx feGaussianBlur');
if(filter){
  const thumb=document.createElement('i'), tabs=all('.filter button');
  filter.prepend(thumb);
  let x=0,w=0,vx=0,vw=0,to=tabs[0],running=false,then=0;
  const place=()=>{x=to.offsetLeft;w=to.offsetWidth;vx=vw=0;put()};
  function put(){
    const fast=Math.abs(vx), blur=Math.min(9,fast/170), pull=Math.min(.16,fast/7500);
    thumb.style.width=w+'px';
    thumb.style.transform=`translateX(${x}px) scale(${1+pull},${1-pull*.9})`;
    blurX.setAttribute('stdDeviation',blur.toFixed(2)+' 0');
    thumb.style.filter=blur>.4?'url(#mbx)':'none';
  }
  function move(now){
    let left=Math.min(.05,(now-then)/1000);then=now;
    while(left>0){
      const dt=Math.min(.008,left);left-=dt;
      vx+=((to.offsetLeft-x)*300-vx*21)*dt;x+=vx*dt;
      vw+=((to.offsetWidth-w)*300-vw*24)*dt;w+=vw*dt;
    }
    if(Math.abs(vx)+Math.abs(vw)<2&&Math.abs(to.offsetLeft-x)<.3){place();running=false;return}
    put();requestAnimationFrame(move);
  }
  place();
  addEventListener('resize',place);
  document.fonts?.ready.then(place);
  tabs.forEach(b=>b.onclick=()=>{
    if(b===to)return;
    const way=Math.sign(b.offsetLeft-to.offsetLeft);
    to=b;
    tabs.forEach(t=>t.setAttribute('aria-pressed',String(t===b)));
    if(reduced.matches)place();
    else if(!running){running=true;then=performance.now();requestAnimationFrame(move)}
    cards.forEach(c=>{
      c.hidden=b.dataset.show!=='all'&&c.dataset.kind!==b.dataset.show;
      c.classList.add('in');
    });
    cards.filter(c=>!c.hidden).forEach((c,i)=>{
      if(!reduced.matches)c.animate([
        {opacity:0,transform:`translateX(${way*70}px)`,filter:'blur(9px)'},
        {opacity:1,filter:'blur(0px)',offset:.6},
        {opacity:1,transform:'none',filter:'none'}
      ],{duration:760,delay:i*55,fill:'backwards',easing:'cubic-bezier(.16,.9,.24,1)'});
    });
    row.scrollLeft=0;
    drawDots();
    layout();
  });
}

/* Buttons: a chevron that grows into an arrow */
all('.go').forEach(btn=>btn.insertAdjacentHTML('beforeend','<svg class="arrow" viewBox="0 0 13 10" aria-hidden="true"><path class="stem" d="M1 5h10.5"/><path class="tip" d="M7.8 1.2L11.6 5 7.8 8.8"/></svg>'));

/* ---------- The studio's own player ----------
   One set of controls for the small films on the page and the large one. The icons always
   follow what the video is really doing, because they are drawn from its own events. */
const clockText=s=>{s=Math.max(0,Math.floor(s||0));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
function player(host,clip,{length=0,open}={}){
  const use=id=>'<svg aria-hidden="true"><use href="#i-'+id+'"/></svg>';
  host.insertAdjacentHTML('beforeend','<button class="big" type="button" tabindex="-1" aria-hidden="true">'+use('play')+'</button><div class="ctrl"><button class="pp" type="button">'+use('play')+'</button><span class="now">0:00</span><input type="range" min="0" max="1000" value="0" step="1" aria-label="Seek"><span class="len">'+clockText(length)+'</span><button class="snd" type="button">'+use('sound')+'</button><button class="exp" type="button">'+use('expand')+'</button></div>');
  const q=s=>host.querySelector(s), pp=q('.pp'), snd=q('.snd'), exp=q('.exp'), bar=q('input');
  const show=(b,id,label)=>{b.querySelector('use').setAttribute('href','#i-'+id);b.setAttribute('aria-label',label);b.title=label};
  let dragging=false, looping=false;
  const time=()=>{
    const total=clip.duration||length||1, p=Math.min(1,clip.currentTime/total);
    if(!dragging)bar.value=p*1000;
    host.style.setProperty('--seen',dragging?bar.value/1000:p);
    q('.now').textContent=clockText(clip.currentTime);
    if(clip.duration)q('.len').textContent=clockText(clip.duration);
    bar.setAttribute('aria-valuetext',clockText(clip.currentTime)+' of '+clockText(total));
  };
  const loop=()=>{time();if(clip.paused){looping=false;return}requestAnimationFrame(loop)};
  const sync=()=>{
    const going=!clip.paused&&!clip.ended;
    host.classList.toggle('playing',going);
    show(pp,going?'pause':'play',going?'Pause':'Play');
    show(snd,clip.muted||!clip.volume?'muted':'sound',clip.muted?'Turn sound on':'Turn sound off');
    if(going&&!looping){looping=true;requestAnimationFrame(loop)}else time();
  };
  const toggle=()=>{
    if(clip.paused||clip.ended){clip.held=false;clip.wake?.();clip.play().catch(()=>{})}
    else{clip.held=true;clip.pause()}
  };
  for(const e of ['play','playing','pause','ended','volumechange','loadedmetadata','seeked','emptied'])clip.addEventListener(e,sync);
  pp.onclick=q('.big').onclick=clip.onclick=toggle;
  snd.onclick=()=>{
    clip.muted=!clip.muted;
    if(!clip.muted)all('.film video').forEach(v=>{if(v!==clip)v.muted=true});   // one voice at a time
  };
  bar.oninput=()=>{dragging=true;clip.wake?.();const total=clip.duration||length;if(total)clip.currentTime=bar.value/1000*total;host.style.setProperty('--seen',bar.value/1000)};
  bar.onchange=()=>{dragging=false;time()};
  if(open){show(exp,'expand','Open the large player');exp.onclick=open}
  else{
    const full=()=>show(exp,document.fullscreenElement?'shrink':'expand',document.fullscreenElement?'Leave full screen':'Full screen');
    full();
    document.addEventListener('fullscreenchange',full);
    exp.onclick=()=>{
      if(document.fullscreenElement)document.exitFullscreen();
      else if(host.requestFullscreen)host.requestFullscreen().catch(()=>{});
      else clip.webkitEnterFullscreen?.();              // iPhone
    };
  }
  sync();
  return {toggle,sync};
}
/* The films inside posts and case studies: swap the plain picture for a player */
all('.still[data-play]').forEach(old=>{
  const box=document.createElement('div'), clip=document.createElement('video'), name=old.dataset.play;
  box.className='still film';
  box.dataset.film=name;
  box.setAttribute('role','group');
  box.setAttribute('aria-label',old.getAttribute('aria-label').replace(/^Play /,'')+' video');
  Object.assign(clip,{muted:true,loop:true,playsInline:true,preload:'none'});
  clip.wake=()=>{if(!clip.getAttribute('src'))clip.src='assets/'+name+'.mp4'};
  clip.addEventListener('playing',()=>clip.classList.add('live'));
  const [m,s]=old.querySelector('.track').textContent.trim().split(':');
  box.append(old.querySelector('img'),clip);
  old.replaceWith(box);
  player(box,clip,{length:m*60+ +s,open:()=>playVideo(name,clip.currentTime)});
});

let current=null;
function playVideo(film,at){
  current=film;
  $('.retry').hidden=true;
  const title=film?FILMS[film]:'Studio showreel';
  $('#videoTitle').textContent=title;
  video.setAttribute('aria-label',title);
  video.poster='assets/'+(film&&film!=='muse'?film:'muse-launch')+'.webp';
  video.src='assets/'+(film||'reel')+'.mp4';
  // Carry on from the same second, not from the start.
  if(at>.2)video.addEventListener('loadedmetadata',()=>{if(Math.abs(video.currentTime-at)>.5)video.currentTime=at},{once:true});
  if(!dialog.open){
    dialog.showModal();
    if(!reduced.matches)$('.cinema').animate([{opacity:0,transform:'scale(.9) translateY(40px)',filter:'blur(14px)'},{opacity:1,transform:'none',filter:'blur(0px)'}],{duration:700,easing:'cubic-bezier(.16,1,.3,1)'});
  }
  all('.frame video,.still video').forEach(v=>v.pause());
  video.play().catch(()=>video.focus());
}
all('.reel').forEach(b=>b.onclick=()=>playVideo(null));
const big=player($('.screen'),video);
/* Large player: controls step aside while you watch, keys work anywhere in it */
let rest;
function stir(){
  const screen=$('.screen');
  screen.classList.remove('idle');clearTimeout(rest);
  rest=setTimeout(()=>{if(!video.paused&&!screen.querySelector('.ctrl :focus-visible'))screen.classList.add('idle')},2400);
}
for(const e of ['pointermove','pointerdown','keydown'])dialog.addEventListener(e,stir);
video.addEventListener('play',stir);
video.addEventListener('pause',()=>{clearTimeout(rest);$('.screen').classList.remove('idle')});
dialog.addEventListener('keydown',e=>{
  if(e.target.matches('button')&&(e.key===' '||e.key==='Enter')||e.ctrlKey||e.metaKey||e.altKey)return;
  const jump={ArrowLeft:-5,ArrowRight:5}[e.key];
  if(jump){e.preventDefault();video.currentTime=Math.max(0,Math.min((video.duration||0)-.1,video.currentTime+jump))}
  else if(e.key===' '||e.key==='k'){e.preventDefault();big.toggle()}
  else if(e.key==='m')$('.screen .snd').click();
  else if(e.key==='f')$('.screen .exp').click();
});
const FILMS={muse:'Meta Muse',school:'Indian School of Motion',claude:'InVideo × Claude',uber:'Uber',mcp:'InVideo MCP',offer:'InVideo Agent Two'};
all('[data-play]').forEach(b=>b.onclick=()=>playVideo(b.dataset.play));
$('.nextvideo').onclick=()=>{
  const shown=cards.filter(c=>!c.hidden).map(c=>c.dataset.src), list=shown.length?shown:Object.keys(FILMS);
  playVideo(list[(list.indexOf(current)+1)%list.length]);
};
$('.retry').onclick=()=>playVideo(current);
video.onerror=()=>{if(dialog.open&&video.hasAttribute('src'))$('.retry').hidden=false};
dialog.onclose=()=>{video.pause();video.removeAttribute('src');video.load()};
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
document.addEventListener('visibilitychange',()=>{if(document.hidden)all('video').forEach(v=>v.pause())});

cards.forEach(card=>{
  const preview=card.querySelector('video');
  let delay;
  card.onclick=()=>playVideo(card.dataset.src);
  card.onpointerenter=e=>{
    if(e.pointerType!=='mouse'||reduced.matches||saveData)return;
    delay=setTimeout(()=>{
      if($('dialog[open]'))return;
      if(!preview.src)preview.src='assets/'+card.dataset.src+'.mp4';
      preview.muted=true;
      preview.play().catch(()=>{});
    },200);
  };
  preview.onplaying=()=>{if(card.matches(':hover'))preview.classList.add('live');else preview.pause()};
  card.onpointerleave=()=>{clearTimeout(delay);preview.pause();preview.classList.remove('live')};
});

/* ---------- Silent previews that play by themselves while in view ----------
   Case studies on every screen, project cards where there is no mouse to hover. */
const touch=matchMedia('(hover: none)');
const slowLine=saveData||/2g/.test(navigator.connection?.effectiveType||'');
if(!reduced.matches&&!slowLine){
  const inView=new IntersectionObserver(entries=>entries.forEach(({target,intersectionRatio})=>{
    const clip=target.querySelector('video');
    if(intersectionRatio>.75&&!document.hidden&&!$('dialog[open]')){
      if(clip.held)return;
      if(clip.wake)clip.wake();
      else if(!clip.src)clip.src='assets/'+target.closest('.project').dataset.src+'.mp4';
      if(!clip.wake)clip.muted=true;
      clip.play().catch(()=>{});
    }else if(!clip.paused)clip.pause();
  }),{threshold:[0,.76]});
  const films=all('.still.film');
  films.forEach(f=>inView.observe(f));
  const frames=touch.matches?cards.map(card=>{
    const frame=card.querySelector('.frame'), clip=frame.querySelector('video');
    clip.onplaying=()=>clip.classList.add('live');
    clip.onpause=()=>clip.classList.remove('live');
    clip.ontimeupdate=()=>{if(clip.currentTime>8)clip.currentTime=0};   // a taste, not the whole download
    inView.observe(frame);
    return frame;
  }):[];
  // Pick up again after the player or the brief closes.
  const resume=()=>[...films,...frames].forEach(el=>{inView.unobserve(el);inView.observe(el)});
  dialog.addEventListener('close',resume);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)resume()});
}

/* ---------- Numbers ----------
   data-roll: big figures turn like a counter, each digit on its own wheel.
   data-count: small ones count up. Both run once, when they come into view. */
function roll(el){
  const wheels=[...el.textContent].map(ch=>{
    const s=document.createElement('span');s.textContent=ch;s.className='digit';
    if(/\d/.test(ch)){
      const w=document.createElement('span');w.className='wheel';w.setAttribute('aria-hidden','true');
      w.innerHTML=Array.from({length:10+Number(ch)+1},(_,n)=>'<i>'+n%10+'</i>').join('');
      s.append(w);s.steps=10+Number(ch);
    }
    return s;
  });
  el.setAttribute('aria-label',el.textContent);
  el.setAttribute('role','text');
  el.replaceChildren(...wheels);
  el.classList.add('rolling');
  return ()=>wheels.forEach((s,i)=>{
    if(!s.steps)return;
    const w=s.firstElementChild, end=-100*s.steps/(s.steps+1);
    w.animate([{transform:'translateY(0)',filter:'blur(0px)'},{filter:'blur(5px)',offset:.18},{filter:'blur(0px)',offset:.7},{transform:`translateY(${end}%)`,filter:'blur(0px)'}],
      {duration:1700+i*260,easing:'cubic-bezier(.16,.84,.24,1)',fill:'forwards'})
      .finished.then(()=>{s.textContent=s.textContent.slice(-1);if(wheels.every(x=>!x.querySelector('.wheel')))el.classList.remove('rolling')}).catch(()=>{});
  });
}
function count(el){
  const [,n,unit]=el.textContent.match(/([\d.]+)(.*)/), places=(n.split('.')[1]||'').length;
  el.style.minWidth=el.offsetWidth+'px';
  el.textContent=(0).toFixed(places)+unit;
  return ()=>{
    const from=performance.now();
    (function step(now){
      const p=Math.min(1,Math.max(0,(now-from)/1500));
      el.textContent=(n*(1-Math.pow(1-p,4))).toFixed(places)+unit;
      if(p<1)requestAnimationFrame(step);
    })(from);
  };
}
if(!reduced.matches){
  const starts=new Map(), seen=new IntersectionObserver(es=>es.forEach(e=>{
    if(e.isIntersecting){seen.unobserve(e.target);starts.get(e.target)()}
  }),{threshold:.7});
  for(const [list,make] of [[all('[data-roll]'),roll],[all('[data-count],.score strong'),count]])
    list.forEach(el=>{starts.set(el,make(el));seen.observe(el)});
}

/* ---------- Case study scenes: they light up as the video beside them plays ---------- */
all('.scenes').forEach(strip=>{
  const shots=[...strip.children], clip=strip.closest('.study').querySelector('.film video');
  shots.forEach(b=>b.onclick=()=>{
    const from=Number(b.dataset.from)+.05;
    if(innerWidth<=1000)return playVideo(b.dataset.film,from);
    clip.wake();clip.held=false;
    const go=()=>{clip.currentTime=from;clip.play().catch(()=>{})};
    if(clip.readyState)go();else{clip.addEventListener('loadedmetadata',go,{once:true});clip.load()}
  });
  const mark=()=>shots.forEach((b,i)=>{
    const from=Number(b.dataset.from), to=Number(shots[i+1]?.dataset.from||clip.duration||60), p=(clip.currentTime-from)/(to-from);
    b.classList.toggle('on',p>=0&&p<1);
    b.style.setProperty('--p',Math.max(0,Math.min(1,p)));
  });
  clip.addEventListener('timeupdate',mark);
  clip.addEventListener('seeked',mark);
});

/* The calendar's loading mark turns while you wait. */
const loader=$('.calWait .mark');
if(!reduced.matches){
  let turned=0, clock=0, on=false;
  const go=now=>{if(!on)return;turned+=Math.min(.05,(now-clock)/1000)*40;clock=now;drawMark(loader,turned);requestAnimationFrame(go)};
  new IntersectionObserver(([e])=>{const was=on;on=e.isIntersecting;if(on&&!was){clock=performance.now();requestAnimationFrame(go)}}).observe(loader);
}

/* ---------- 18M+: the logo's six dots on their tilted ring, large in front and small behind ---------- */
const globe=$('.globe');
if(globe){
  const ring=globe.querySelector('ellipse'), balls=all('.globe i'), words=$('#reach p'), total=$('#reach strong');
  let rx=0, ry=0, lean=0, turned=18, clock=0, on=false;
  function fit(){
    const W=globe.clientWidth, H=globe.clientHeight, big=balls[0].offsetWidth;
    lean=-(W<600?13:16);
    const tilt=lean*Math.PI/180;
    // Clear of the words above and below, and inside the page at both ends.
    ry=Math.max(words.offsetHeight/2+big*.62+W*.045,W*.2);
    rx=Math.sqrt(Math.max(0,((W-big*.72)/2)**2-(ry*Math.sin(tilt))**2))/Math.cos(tilt);
    for(const [k,v] of Object.entries({cx:W/2,cy:H/2,rx,ry,transform:`rotate(${lean} ${W/2} ${H/2})`}))ring.setAttribute(k,v);
    draw();
  }
  function draw(){
    const t=lean*Math.PI/180;
    balls.forEach((ball,i)=>{
      const a=(i*60+turned)*Math.PI/180, x=Math.cos(a)*rx, y=Math.sin(a)*ry, near=(Math.sin(a)+1)/2;
      ball.style.transform=`translate(-50%,-50%) translate(${x*Math.cos(t)-y*Math.sin(t)}px,${x*Math.sin(t)+y*Math.cos(t)}px) scale(${.3+.7*near})`;
      ball.style.setProperty('--far',Math.max(0,.7-near*1.2).toFixed(3));
    });
  }
  const go=now=>{if(!on)return;turned+=Math.min(.05,(now-clock)/1000)*11;clock=now;draw();requestAnimationFrame(go)};
  fit();
  addEventListener('resize',fit);
  document.fonts?.ready.then(fit);
  if(!reduced.matches){
    new IntersectionObserver(([e])=>{const was=on;on=e.isIntersecting;if(on&&!was){clock=performance.now();requestAnimationFrame(go)}}).observe(globe);
    new IntersectionObserver(([e],o)=>{
      if(!e.isIntersecting)return;
      o.disconnect();
      const from=performance.now();
      (function step(now){
        const p=Math.min(1,Math.max(0,(now-from)/1800)), n=18*(1-Math.pow(1-p,4));
        total.textContent=p<1?Math.floor(n)+'M+':'18M+';
        if(p<1)requestAnimationFrame(step);
      })(from);
    },{threshold:.6}).observe(total);
  }
}

/* ---------- Phone hero: the reel plays in the card, the rocket leaves from its top edge ---------- */
const reelCard=$('.reelCard');
if(reelCard){
  const clip=reelCard.querySelector('video');
  if(!reduced.matches&&!saveData)new IntersectionObserver(([e])=>{
    if(!e.isIntersecting||!reelCard.offsetWidth)return clip.pause();
    if(!clip.src)clip.src='assets/reel-loop.mp4';
    clip.muted=true;clip.play().catch(()=>{});
  }).observe(reelCard);
  clip.onplaying=()=>reelCard.querySelector('use').setAttribute('href','#i-expand');
  clip.onpause=()=>reelCard.querySelector('use').setAttribute('href','#play');
}

/* ---------- Process: moves on by itself until someone picks a step ---------- */
const steps=all('.step'), scenes=all('.art img'), process=$('#process'), wide=matchMedia('(min-width:761px)');
function showStep(i){
  steps.forEach((s,k)=>{
    s.classList.toggle('on',k===i);
    s.querySelector('button').setAttribute('aria-expanded',String(k===i));
    scenes[k].classList.toggle('on',k===i);
  });
}
steps.forEach((s,i)=>{
  s.style.setProperty('--n',i);
  s.querySelector('button').onclick=()=>{
    if(!wide.matches)return;
    process.classList.remove('auto');process.dataset.held='1';showStep(i);
  };
  s.querySelector('i').onanimationend=()=>showStep((i+1)%steps.length);
});
if(process)new IntersectionObserver(([e])=>{
  process.classList.toggle('auto',e.isIntersecting&&!process.dataset.held&&!reduced.matches&&wide.matches);
},{threshold:.35}).observe(process);

/* Case studies: mark the chapter being read */
const chapterLinks=all('.toc a');
if(chapterLinks.length){
  const mark=()=>{
    let at=chapterLinks[0];
    for(const a of chapterLinks)if(document.getElementById(a.hash.slice(1)).getBoundingClientRect().top<innerHeight*.42)at=a;
    chapterLinks.forEach(a=>{if(a===at)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')});
  };
  addEventListener('scroll',()=>requestAnimationFrame(mark),{passive:true});
  mark();
}

/* ---------- FAQ ---------- */
all('details').forEach(row=>{
  const summary=row.querySelector('summary');
  let motion,open=false;
  summary.onclick=e=>{
    e.preventDefault();
    open=!open;
    const from=row.offsetHeight;
    motion?.cancel();
    row.open=true;
    row.classList.toggle('expanded',open);
    const to=open?row.offsetHeight:summary.offsetHeight;
    if(reduced.matches){row.open=open;return}
    motion=row.animate([{height:from+'px'},{height:to+'px'}],{duration:380,easing:'cubic-bezier(.2,.75,.2,1)'});
    motion.onfinish=()=>{row.open=open;motion=null};
  };
});

/* ---------- Project brief ---------- */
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

/* Cal.com's own embed, filled in with the answers. It loads when the form opens its third question. */
const CAL='veronix/launch-call';
let calReady=false, calFrame='';
function loadCal(){
  if(window.Cal)return;
  (function(C,A,L){const p=(a,ar)=>a.q.push(ar), d=C.document;C.Cal=C.Cal||function(){const cal=C.Cal, ar=arguments;if(!cal.loaded){cal.ns={};cal.q=cal.q||[];const s=d.createElement('script');s.src=A;s.onerror=calFailed;d.head.appendChild(s);cal.loaded=true}if(ar[0]===L){const api=function(){p(api,arguments)}, ns=ar[1];api.q=api.q||[];if(typeof ns==='string'){cal.ns[ns]=cal.ns[ns]||api;p(cal.ns[ns],ar);p(cal,['initNamespace',ns])}else p(cal,ar);return}p(cal,ar)}})(window,'https://app.cal.com/embed/embed.js','init');
  Cal('init','launch',{origin:'https://app.cal.com'});
  Cal.ns.launch('ui',{theme:'light',hideEventTypeDetails:true,layout:'month_view',cssVarsPerTheme:{light:{'cal-brand':'#000000'}}});
  Cal.ns.launch('on',{action:'linkReady',callback:()=>{calReady=true;cal.classList.add('ready')}});
  Cal.ns.launch('on',{action:'linkFailed',callback:calFailed});
  Cal.ns.launch('on',{action:'bookingSuccessful',callback:()=>{$('#callTitle').textContent='All set';$('#calendar h2').textContent='You’re booked. Talk soon.'}});
}
function calFailed(){
  const wait=$('.calWait p');
  wait.innerHTML='The calendar didn’t load. <a target="_blank" rel="noopener noreferrer">Book on Cal.com instead</a>';
  wait.querySelector('a').href='https://cal.com/'+CAL;
}
function book(){
  const [name,site,type,deadline,budget]=answers;
  const notes=['Product: '+site,'Video: '+type,'Timeline: '+deadline,'Budget: '+budget+' USD'].join('\n');
  brief.setAttribute('aria-label','Book your 30-minute call');
  brief.removeAttribute('aria-labelledby');
  const key=name+notes;
  if(key!==calFrame){
    calFrame=key;
    loadCal();
    cal.classList.remove('ready');
    $('#cal').replaceChildren();
    Cal.ns.launch('inline',{elementOrSelector:'#cal',calLink:CAL,config:{name,notes,theme:'light',layout:'month_view'}});
    setTimeout(()=>{if(!calReady)calFailed()},15000);
  }
  $('#calendar h2').focus({preventScroll:true});
}
function render(){
  brief.scrollTop=0;
  $('.meter').style.width=(step===5?100:(step+1)*20)+'%';
  form.hidden=step===5;
  cal.hidden=!form.hidden;
  brief.classList.toggle('booking',step===5);
  if(step===5)return book();
  if(step>=2)loadCal();
  brief.removeAttribute('aria-label');
  brief.setAttribute('aria-labelledby','question');
  const [q,options]=questions[step];
  $('#question').textContent=q;
  $('#count').textContent='Question '+(step+1)+' of 5';
  $('#hint').textContent=step===4?'Next, pick a time. We’ll have your answers before the call.':step===1?'No website yet? A company name works too.':'';
  $('.advance').firstChild.data=step===4?'Choose a time':'Continue';
  $('#steps .back').hidden=step===0;
  fields.replaceChildren();
  if(Array.isArray(options)){
    fields.className='options';
    options.forEach(option=>{
      const label=document.createElement('label'), input=document.createElement('input');
      Object.assign(input,{type:'radio',name:'answer',value:option,required:true,checked:answers[step]===option});
      input.onchange=()=>answers[step]=option;
      label.append(input,option);
      fields.append(label);
    });
    $('#question').focus({preventScroll:true});
  }else{
    fields.className='';
    const input=document.createElement('input');
    Object.assign(input,{type:'text',name:'answer',required:true,maxLength:step?160:80,placeholder:options,value:answers[step],autocomplete:step?'off':'name'});
    input.setAttribute('aria-labelledby','question');
    input.oninput=()=>{input.setCustomValidity('');answers[step]=input.value};
    fields.append(input);
    input.focus();
  }
  if(!reduced.matches)for(const [i,el] of [$('#question'),fields].entries())
    el.animate([{opacity:0,transform:'translateY(30px)',filter:'blur(10px)'},{opacity:1,transform:'none',filter:'blur(0px)'}],{duration:700,delay:i*80,fill:'backwards',easing:'cubic-bezier(.2,.75,.2,1)'});
}
form.onsubmit=e=>{
  e.preventDefault();
  const value=(new FormData(form).get('answer')||'').trim();
  if(!value){const input=fields.firstChild;input.setCustomValidity('Enter a few words to continue.');input.reportValidity();return}
  answers[step++]=value;
  render();
};
// Keep the question in the middle of what is left above the phone's keyboard.
const seenArea=window.visualViewport;
seenArea?.addEventListener('resize',()=>{if(brief.open)brief.style.height=seenArea.height+'px'});
function openBrief(){
  brief.style.height='';
  step=0;
  toggle(false);
  if(!brief.open)brief.showModal();
  render();
}
all('.start').forEach(b=>b.onclick=openBrief);
all('.back').forEach(b=>b.onclick=()=>{step=Math.max(0,step-1);render()});
$('.exit').onclick=()=>brief.close();
brief.onclose=()=>{answers.fill('');calFrame='';$('#cal').replaceChildren();$('#callTitle').textContent='30-minute video call';$('#calendar h2').textContent='Pick a time to talk.';fields.replaceChildren()};

/* ---------- Menu ---------- */
const menu=$('.menu');
function toggle(open){
  header.classList.toggle('menuOpen',open);
  menu.setAttribute('aria-expanded',String(open));
  menu.setAttribute('aria-label',open?'Close menu':'Menu');
}
menu.onclick=()=>toggle(!header.classList.contains('menuOpen'));
document.addEventListener('click',e=>{if(!menu.contains(e.target))toggle(false)});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&header.classList.contains('menuOpen')){toggle(false);menu.focus()}
});

/* Case study pages link here to open the brief */
function handleBriefLink(){if(location.hash==='#brief-start')openBrief()}
addEventListener('hashchange',handleBriefLink);
handleBriefLink();
