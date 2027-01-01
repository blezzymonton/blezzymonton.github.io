(function(){
var root=document.documentElement,calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
function $(q,e){return Array.prototype.slice.call((e||document).querySelectorAll(q))}
function fit(){var w=root.clientWidth;root.style.setProperty('--s',w/(matchMedia('(max-width:640px)').matches?390:1280))}
fit();addEventListener('resize',fit);if(window.ResizeObserver)new ResizeObserver(fit).observe(root);

/* opening curtain */
var intro=document.querySelector('.intro'),opened=false,timer;
function open(){
  if(opened)return;opened=true;clearTimeout(timer);intro.classList.add('open');root.classList.remove('locked');fit();setTimeout(fit,100);
  setTimeout(function(){intro.classList.add('gone')},calm?700:3200);
}
if('scrollRestoration' in history)history.scrollRestoration='manual';
scrollTo(0,0);root.classList.add('locked');fit();
var pics=$('img',intro).map(function(i){return i.decode?i.decode().catch(function(){}):0});
Promise.race([Promise.all(pics),new Promise(function(r){setTimeout(r,4000)})]).then(function(){timer=setTimeout(open,3400)});
intro.addEventListener('click',function(e){
  var a=e.target.closest('a');open();
  if(a){e.preventDefault();go(a.getAttribute('href').slice(1))}
});
['wheel','touchmove','keydown'].forEach(function(n){addEventListener(n,function(e){if(n!=='keydown'||e.key!=='Tab')open()},{passive:true})});
function go(id){
  fit();
  var t=$('[data-sec="'+id+'"]').filter(function(e){return e.getClientRects().length})[0];
  if(t)scrollTo({top:id==='short'?0:t.getBoundingClientRect().top+scrollY-30,behavior:'auto'});
  fit();
}

/* lights on, and small silent previews that only run while on screen */
var lit=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('lit');lit.unobserve(e.target)}})},{threshold:.3});
$('[data-lit]').forEach(function(e){lit.observe(e)});
var live=new Set();
function start(v){if(!v.src)v.src=v.dataset.src;var p=v.play();if(p)p.catch(function(){})}
if(!calm){
  var seen=new IntersectionObserver(function(es){es.forEach(function(e){
    if(e.isIntersecting){live.add(e.target);if(!box.open)start(e.target)}else{live.delete(e.target);e.target.pause()}
  })},{threshold:.15});
  $('.pv').forEach(function(v){v.muted=true;seen.observe(v)});
}

/* swipe dots on phones */
$('.rail').forEach(function(r){
  var dots=$('.dot',r.parentNode);
  r.addEventListener('scroll',function(){var n=Math.round(r.scrollLeft/278);dots.forEach(function(d,i){d.style.background=i===n?'#fff3da':'rgba(255,243,218,.4)'})},{passive:true});
});

/* full-screen player */
var names={short:'Short film',aiugc:'AI UGC ads',ugc:'Non AI UGC ads',film:'AI film ads',music:'Music ads',velo:'Velocity edits'};
var box=document.querySelector('dialog'),film=box.querySelector('video'),label=box.querySelector('.name'),err=box.querySelector('.err'),nav=$('.nv',box),cat,num,list=[],from,deep=false;
/* the player follows the left-to-right order on the page */
function row(c){return $(".desk .frame").map(function(b){return b.dataset.v}).filter(function(v){return v.replace(/\d$/,"")===c})}
/* visitor stats: counts which videos get opened; does nothing if the counter is blocked */
function tally(id){
  try{
    var b=document.querySelector('.frame[data-v="'+id+'"]'),c=names[id.replace(/\d$/,'')],t=b.getAttribute('aria-label').replace(/^Play: /,'');
    if(window.goatcounter&&goatcounter.count)goatcounter.count({path:'video-'+id,title:id==='short'?t:c+': '+t,event:true});
  }catch(e){}
}
function show(id){
  tally(id);
  cat=id.replace(/\d$/,'');list=row(cat);num=/\d$/.test(id)?list.indexOf(id)+1:0;
  label.textContent=names[cat]+(num?', '+num+' of '+list.length:'');nav.forEach(function(b){b.hidden=!num});
  err.hidden=true;film.poster='images/v_'+id+'.webp';unhook();if(id==='short')longFilm();else{film.src='videos/'+id+'.mp4';roll()}
}
function roll(){var p=film.play();if(p)p.catch(function(){})}
/* the short film is stored in small parts; hls.js joins them, Safari does it by itself */
var parts='videos/short/film.m3u8',hls=null;
function unhook(){if(hls){hls.destroy();hls=null}}
function longFilm(){
  film.removeAttribute('src');
  function begin(){
    if(!box.open||cat!=='short')return;
    if(window.Hls&&Hls.isSupported()){
      hls=new Hls({maxBufferLength:30});
      hls.on(Hls.Events.ERROR,function(e,d){if(d.fatal)err.hidden=false});
      hls.loadSource(parts);hls.attachMedia(film);roll();
    }else if(film.canPlayType('application/vnd.apple.mpegurl')){film.src=parts;roll()}
    else err.hidden=false;
  }
  if(window.Hls)return begin();
  var t=document.createElement('script');t.src='https://cdn.jsdelivr.net/npm/hls.js@1.5.20/dist/hls.light.min.js';t.onload=t.onerror=begin;document.head.appendChild(t);
}
function step(d){show(list[(num-1+d+list.length)%list.length])}
function stop(){film.pause();unhook();if(film.getAttribute('src')){film.removeAttribute('src');film.load()}}
function shut(){
  stop();if(box.open)box.close();root.classList.remove('locked');fit();
  live.forEach(start);if(from){from.focus({preventScroll:true});from=null}
}
$('.frame').forEach(function(b){b.addEventListener('click',function(){
  from=b;live.forEach(function(v){v.pause()});box.showModal();root.classList.add('locked');if(!deep){history.pushState({film:1},'');deep=true}show(b.dataset.v);
})});
nav[0].addEventListener('click',function(){step(-1)});nav[1].addEventListener('click',function(){step(1)});
box.querySelector('.x').addEventListener('click',shut);
film.addEventListener('error',function(){if(film.getAttribute('src'))err.hidden=false});
box.addEventListener('cancel',function(e){e.preventDefault();shut()});
box.addEventListener('close',function(){if(!box.open&&from)shut()});
addEventListener('popstate',function(){deep=false;if(box.open)shut()});
})();
