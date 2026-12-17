(() => {
'use strict';
const $=id=>document.getElementById(id);
const all=sel=>Array.from(document.querySelectorAll(sel));
const page=document.body.dataset.page;
const preview=window.joeunPreview;
const track=(action,params={})=>{
 if(window.__joeunAnalytics && typeof window.gtag==='function')
  window.gtag('event',action,{page_path:location.pathname,...params,transport_type:'beacon'});
};
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const topBtn=document.querySelector('.to-top');
function setLocation(){
 topBtn.classList.toggle('show',scrollY>420);
 if(page!=='index')return;
 const y=document.querySelector('header').offsetHeight+70;
 const current=['contact','guide','about','projects'].find(k=>$(k).getBoundingClientRect().top<=y)||'index';
 all('[data-nav]').forEach(a=>{if(a.dataset.nav===current)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});
}
window.addEventListener('scroll',setLocation,{passive:true});
window.addEventListener('resize',setLocation);
setLocation();
document.addEventListener('click',e=>{
 const a=e.target.closest('a[href]');if(!a)return;
 const h=a.getAttribute('href');
 if(h.startsWith('tel:'))track('contact_phone_click');
 if(h.startsWith('mailto:'))track('contact_email_click');
 if(h.startsWith('https://talk.naver.com/'))track('contact_talktalk_click');
 if(h.endsWith('/_xkbwWn/chat'))track('contact_kakao_click');
 if(a.classList.contains('card'))track('case_open',{space:a.dataset.kind,product:h.split('=')[1]});
 if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.defaultPrevented)return;
 if(h==='#top'){
  e.preventDefault();
  if(!preview){try{const url=new URL(location.href);url.hash='';history.replaceState(null,'',url)}catch{}}
  else preview.update(preview.path.split('#')[0]);
  scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'});
  document.querySelector('.brand').focus({preventScroll:true});
 }else if(preview && h.startsWith('#')){
  e.preventDefault();preview.update(preview.path.split('#')[0]+h);$(h.slice(1))?.scrollIntoView();
 }else if(preview && /^[a-z0-9-]+\.html/.test(h)){
  e.preventDefault();preview.navigate(h);
 }
});
const tabs=all('[data-filter]');
if(tabs.length){
 const isMain=page==='index',param=isMain?'category':'type';
 const route=()=>preview?new URL(preview.path,'https://preview.invalid/'):new URL(location.href);
 function apply(){
  const choice=route().searchParams.get(param);
  const active=tabs.find(t=>t.dataset.filter===choice)||tabs[0];
  const key=active.dataset.filter;
  for(const t of tabs)t.setAttribute('aria-pressed',String(t===active));
  for(const elem of all('[data-kind]'))elem.hidden=key!=='all'&&elem.dataset.kind!==key;
  if(!isMain)document.querySelector('.hint span').hidden=all('.collection:not([hidden]) .thumb').length<2;
  $('status').textContent=active.innerText.replace(/\s+/g,' ')+' 시공사진';
 }
 tabs.forEach(t=>t.addEventListener('click',()=>{
  const url=route(),key=t.dataset.filter;
  if(key==='all')url.searchParams.delete(param);else url.searchParams.set(param,key);
  url.hash=isMain?'projects':'';
  if(preview)preview.update(url.pathname.slice(1)+url.search+url.hash);
  else if(url.href!==location.href){try{history.pushState(null,'',url)}catch{location.href=url.href;return}}
  apply();track('case_filter',{space:isMain?key:page,product:isMain?'all':key});
 }));
 addEventListener('popstate',apply);apply();
}
function swipe(el,move){
 let start=null;
 el.ontouchstart=e=>{start=e.touches.length===1?e.touches[0]:null};
 el.ontouchcancel=()=>{start=null};
 el.ontouchend=e=>{
  if(!start||e.touches.length||window.visualViewport?.scale>1.05)return;
  const end=e.changedTouches[0],dx=start.clientX-end.clientX,dy=start.clientY-end.clientY;
  if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.35)move(Math.sign(dx));
  start=null;
 };
}
if($('pause')){
 const slides=all('.slide'),container=document.querySelector('.carousel');
 const bars=slides.map(()=>document.querySelector('.progress').appendChild(document.createElement('i')));
 let index=0,timer,visible=true,paused=reduced.matches;
 function schedule(){
  clearTimeout(timer);
  if(!paused&&visible&&!document.hidden)timer=setTimeout(()=>move(1),4000);
 }
 function move(delta){
  index=(index+slides.length+delta)%slides.length;
  slides.forEach((s,i)=>{s.hidden=index!==i;bars[i].classList.toggle('active',index===i)});
  slides[(index+1)%slides.length].querySelector('img').loading='eager';
  schedule();
 }
 function toggle(value){
  paused=value;$('pause').classList.toggle('paused',value);
  $('pause').setAttribute('aria-label',value?'자동 전환 재생':'자동 전환 일시정지');schedule();
 }
 $('pause').onclick=()=>toggle(!paused);
 $('back').onclick=()=>move(-1);$('forward').onclick=()=>move(1);
 swipe(container,move);
 container.addEventListener('focusin',e=>{if(e.target.classList.contains('slide'))toggle(true)});
 if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule()}).observe(container);
 document.addEventListener('visibilitychange',schedule);
 toggle(paused);move(0);
}
const viewer=document.querySelector('dialog');
if(viewer){
 let list=[],pos=0,opener;
 const big=$('large');
 function move(n){
  pos=(pos+n+list.length)%list.length;
  const img=list[pos].querySelector('img');
  $('error').hidden=true;
  big.src=img.src;big.alt=img.alt;
  $('caption').textContent=img.alt;
  $('viewer-title').textContent=list[pos].closest('section').querySelector('h2').firstChild.textContent;
  $('counter').textContent=(pos+1)+' / '+list.length;
  $('prev').hidden=$('next').hidden=list.length<2;
  if(list.length>1)list[(pos+1)%list.length].querySelector('img').loading='eager';
 }
 big.onerror=()=>{$('error').hidden=false};
 all('.thumb').forEach(btn=>btn.onclick=()=>{
  list=all('.collection:not([hidden]) .thumb');
  opener=btn;pos=list.indexOf(btn);move(0);viewer.showModal();
  track('case_photo_view',{photo_id:btn.dataset.srcid});
 });
 $('close').onclick=()=>viewer.close();
 viewer.onclose=()=>opener?.focus({preventScroll:true});
 $('next').onclick=()=>move(1);$('prev').onclick=()=>move(-1);
 viewer.onkeydown=e=>{if(e.key==='ArrowRight')move(1);if(e.key==='ArrowLeft')move(-1)};
 swipe(document.querySelector('.stage'),move);
}
if($('copy'))$('copy').onclick=async()=>{
 const el=document.querySelector('textarea');let ok=false;
 try{await navigator.clipboard.writeText(el.value);ok=true}catch{
  el.focus();el.select();el.setSelectionRange(0,el.value.length);
  try{ok=document.execCommand('copy')}catch{}
 }
 $('copy-result').textContent=ok?'복사했습니다. 톡톡이나 카카오톡에 붙여 넣어 주세요.':'선택한 내용을 길게 누르거나 Ctrl+C로 복사해 주세요.';
 if(ok)track('quote_template_copy');
};
if(preview&&preview.path.includes('#')){
 const dest=$(preview.path.split('#')[1]);
 if(dest)requestAnimationFrame(()=>dest.scrollIntoView({behavior:'instant'}));
}
})();
