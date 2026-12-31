'use strict';
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const app = $('#app'), scene = $('#scene'), panel = $('#panel');
const ART = 'assets/art/';
const STORAGE_KEY = 'flag-quest.v1';
const faces = ['pip', 'bunny', 'lion', 'pup', 'koala', 'duck'];
const faceNames = ['Red panda', 'Bunny', 'Lion', 'Puppy', 'Koala', 'Duck'];
const faceColors = ['#ffdf73','#f9a5c9','#a2e77a','#99dcff','#e1b1ff','#98f4e2'];
const flagName = code => COUNTRIES[code];
const regionOf = code => REGIONS.findIndex(r => r.codes.includes(code));
const countryName = code => ['us','gb','ae','bs','do','ph','nl','cd','cg','mv','cf','mh','sb'].includes(code) ? 'the '+flagName(code) : flagName(code);
const storyFlags = i => REGIONS[i].codes.slice(0,6);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const icons = {
  play:'<path d="M4 4.6Q4 .7 7.4 2.7L21 10.4Q23.6 12 21 13.6L7.4 21.3Q4 23.3 4 19.4Z"/>',
  right:'<path d="M3 10a2 2 0 0 0 0 4h11l-4 4a2 2 0 1 0 3 3l8-7.6a2 2 0 0 0 0-2.8L13 3a2 2 0 1 0-3 3l4 4Z"/>',
  back:'<path d="M21 10a2 2 0 0 1 0 4H10l4 4a2 2 0 1 1-3 3l-8-7.6a2 2 0 0 1 0-2.8L11 3a2 2 0 1 1 3 3l-4 4Z"/>',
  down:'<path d="M2.8 8.5C1.9 7 2.6 5.8 4.1 5.8h15.8c1.5 0 2.2 1.2 1.3 2.7l-7.5 9.4a2.2 2.2 0 0 1-3.4 0Z"/>',
  close:'<path d="M5 5 19 19M19 5 5 19" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"/>',
  yes:'<path d="M3.5 12.5 9 18 20.5 6" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>',
  sound:'<path d="M1 9a2 2 0 0 1 2-2h3l5-4c1-.7 2 .1 2 1.3v15.4c0 1.2-1 2-2 1.3l-5-4H3a2 2 0 0 1-2-2Z"/><path d="M16 8q3.3 4 0 8m3-11q6 7 0 14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
  mute:'<path d="M1 9a2 2 0 0 1 2-2h3l5-4c1-.7 2 .1 2 1.3v15.4c0 1.2-1 2-2 1.3l-5-4H3a2 2 0 0 1-2-2Z"/><path d="m16 9 6 6m0-6-6 6" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/>',
  pause:'<rect x="4" y="3" width="6" height="18" rx="2"/><rect x="14" y="3" width="6" height="18" rx="2"/>',
  settings:'<path fill-rule="evenodd" d="M10 1q2-.6 4 0l.7 2.6 1.6.7 2.4-1.2a13 13 0 0 1 2.7 2.8l-1.3 2.4.6 1.5 2.6.7a13 13 0 0 1-.1 3.7l-2.7.7-.6 1.5 1.2 2.3q-1 1.5-2.8 2.6l-2.4-1.2-1.5.6-.8 2.6a13 13 0 0 1-3.7-.1l-.7-2.6-1.5-.7-2.5 1.2a12 12 0 0 1-2.6-2.8l1.2-2.4-.6-1.5-2.6-.7a13 13 0 0 1 0-3.8l2.6-.8.8-1.6-1.2-2.3a11 11 0 0 1 2.8-2.6l2.3 1.3 1.5-.6ZM12 7.4a4.6 4.6 0 1 0 0 9.2 4.6 4.6 0 0 0 0-9.2"/>',
  home:'<path d="M2 10 11 2.5q1-.9 2 0l9 7.5q2 2.2-1 2.5h-1V20q0 2-2 2h-4v-6q0-1-1-1h-2q-1 0-1 1v6H6q-2 0-2-2v-7.5H3Q0 12.2 2 10Z"/>',
  lock:'<path d="M7 11V8a5 5 0 0 1 10 0v3" stroke="currentColor" stroke-width="3" fill="none"/><path fill-rule="evenodd" d="M6 9h12q3 0 3 3v7q0 3-3 3H6q-3 0-3-3v-7q0-3 3-3Zm6 4a2 2 0 0 0-1 3.75V19h2v-2.25A2 2 0 0 0 12 13"/>',
  star:'<path d="M10.7 2a1.5 1.5 0 0 1 2.6 0l2.6 5.5 6 .9a1.4 1.4 0 0 1 .8 2.4L18.3 15l1 6a1.4 1.4 0 0 1-2 1.4L12 19.5l-5.3 2.9a1.4 1.4 0 0 1-2-1.4l1-6-4.4-4.2a1.4 1.4 0 0 1 .8-2.4l6-.9Z"/>',
  plus:'<path d="M3 12h18M12 3v18" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>',
  pen:'<path d="M15 4 5 14l-1 5 5-1L19 8zm1-1 1.5-1.5a2.5 2.5 0 0 1 3.5 0L22.5 3a2.5 2.5 0 0 1 0 3.5L21 8ZM3 21h18v2H3Z"/>',
  replay:'<path d="M4.5 11a8.2 8.2 0 1 1 1 6M2 5l2 7 6-3" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="3" stroke-linejoin="round"/>',
  heart:'<path d="M12 21C-8 7 5-3 12 5.6 19-3 32 7 12 21Z"/>',
  bulb:'<path d="M7 14.8A8 8 0 1 1 17 15l-1.2 2H8.3ZM8 19h8q0 4-4 4t-4-4"/>',
  search:'<circle cx="10" cy="10" r="7.5" fill="none" stroke="currentColor" stroke-width="3"/><path d="m16 16 6 6" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
  info:'<circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="2.5"/><circle cx="12" cy="7" r="1.7"/><path d="M12 12v5" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
};
function icon(name) {
  return `<svg class="icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${icons[name]||''}</svg>`;
}
function art(name,alt='',cls='') {
  return `<img class="${cls}" src="${ART+name}.webp" alt="${esc(alt)}" draggable="false">`;
}
function flag(code, label=flagName(code)) {
  return `<img class="flag" src="assets/flags/${code}.svg" alt="${esc(label)}" draggable="false">`;
}
function round(act,text,symbol=act,attrs='') {
  return `<button class="round" type="button" data-act="${act}" aria-label="${esc(text)}" title="${esc(text)}" ${attrs}>${icon(symbol)}</button>`;
}
function makePilot(name='Explorer',face=0) {
  return {name,face,chapter:0,step:0,hasRead:false,book:{},end:false};
}
function initialState() {
  return {pilots:[makePilot()],active:0,sound:true,motion:true,voice:true,auto:false};
}
let saving=true;
function readState(){
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (data?.pilots?.[data.active] && data.pilots.every(p => typeof p.name==='string' && faces[p.face] && p.book)) return {auto:false,...data};
  }catch{ saving=false; }
  return initialState();
}
let state = readState();
const pilot = () => state.pilots[state.active];
function save() {
  try{ localStorage.setItem(STORAGE_KEY,JSON.stringify(state));saving=true; }
  catch{if(saving) toast('This browser can’t save. Keep this tab open to keep playing.');saving=false;}
}
const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
const reduced=()=>!state.motion||motionPreference.matches;
const actions = {};
let page='home', soundContext, toastTimer;
const pendingTimers = new Set();
const paused=()=>document.hidden||panel.open;

// Give a player the full time to see a card or a hint after a break.
// Auto-advance is special. If interrupted, leave Next up for the player.
function later(fn,ms,automatic=false){
  if(automatic&&paused())return;
  const timer={automatic,start(){
    timer.id=setTimeout(()=>{
      pendingTimers.delete(timer);
      fn();
    },ms);
  }};
  pendingTimers.add(timer);
  if(!paused())timer.start();
}
function clearPending(){
  for(const timer of pendingTimers)clearTimeout(timer.id);
  pendingTimers.clear();
}
const motionObserver=window.IntersectionObserver&&new IntersectionObserver(entries=>{
  for(const entry of entries)entry.target.classList.toggle('offscreen',!entry.isIntersecting);
});
function syncMotion(){
  document.body.classList.toggle('reduced',!state.motion);
  if(reduced())$('#confetti').replaceChildren();
  if(document.body.classList.toggle('paused',paused())){
    stopSpeech();
    for(const timer of pendingTimers){
      clearTimeout(timer.id);
      timer.id=null;
      if(timer.automatic)pendingTimers.delete(timer);
    }
  }else{
    for(const timer of pendingTimers)if(timer.id==null)timer.start();
  }
}
function toast(text,duration=2600){
  const el=$('#toast');
  clearTimeout(toastTimer);el.textContent=text;
  toastTimer=setTimeout(()=>{el.textContent='';},duration);
}
function screen(name,content,bg='bay'){
  clearPending();stopSpeech();hideDialog();page=name;
  $('#toast').textContent='';
  document.body.dataset.page=name;
  if(name!=='home')document.body.classList.add('started');
  $('#confetti').replaceChildren();
  motionObserver?.disconnect();
  scene.style.backgroundImage=`url("${ART+bg}.webp")`;
  app.innerHTML=`<section class="screen ${name}">${content}</section>`;
  syncMotion();
  // Watch just the elements that can loop, including a highlighted answer.
  if(motionObserver){
    for(const el of $$('.cloth,.gleam,.hero img,.here .pin,.guide-face,.arena button',app))motionObserver.observe(el);
  }
  window.scrollTo(0,0);
  app.focus({preventScroll:true});
}
function soundButton(){
  return round('sound',state.sound?'Mute sound':'Turn sound on',state.sound?'sound':'mute',`aria-pressed="${state.sound}"`);
}
function playerButton(){
  const p=pilot();
  return `<button type="button" class="player-button" data-act="pilots" aria-label="Switch player, ${esc(p.name)}">${art(faces[p.face],'','avatar')}<span>${esc(p.name)}</span>${icon('down')}</button>`;
}
function gleams(spots) {
  return spots.map(([x,y,size],i)=>`<i class="gleam" style="--x:${x}%;--y:${y}%;--s:${size}px;--d:-${i*.85}s" aria-hidden="true"></i>`).join('');
}
function bunting(){
  const codes=['br','jp','gb','ca','pk','fr','za','us','se'];
  const flags=codes.map((c,i)=>{
    const cord=t=>[50+100*t,44-246*t*t];
    const [x,y]=cord((i-4)*.098),[mx,my]=cord((i-4)/7);
    return `<button class="pennant" style="--x:${x}%;--y:${y}%;--mobile-x:${mx}%;--mobile-y:${my}%;--tilt:${(4-i)*3.72}deg;--lag:-${i*1.26}s" data-act="flag" data-code="${c}" aria-label="Explore ${flagName(c)}"><span class="cloth">${flag(c,'')}<i class="clip"></i></span></button>`;
  }).join('');
  return `<nav class="bunting" aria-label="Discover a flag"><svg class="cord" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">${['#844021','#f3b45d','#ffe6a1'].map((c,i)=>`<path d="M0 -17.5Q500 105.5 1000 -17.5" stroke="${c}" stroke-width="${6-2*i}" fill="none" vector-effect="non-scaling-stroke"/>`).join('')}</svg>${flags}</nav>`;
}
function home(){
  const resume=pilot().hasRead&&!pilot().end;
  screen('home',`
    <div class="stage">
      <svg class="trail" viewBox="0 0 1400 800" preserveAspectRatio="none" aria-hidden="true"><path d="M1490 150C1300 345 1220 126 1314 136C1432 148 1350 364 1070 367"/></svg>
      ${gleams([[38,73,12],[68,83,15],[30,78,22],[61,76,9],[83,81,24],[22,82,13],[73,72,14],[64,91,20]])}
      <div class="brand">
        <h1>${art('logo','Flag Quest')}${gleams([[13,15,20],[88,39,34],[56,86,26]])}</h1>
        <p class="intro-line stroked">Match flags to deliver Pip’s mail!</p>
      </div>
      <button type="button" class="hero" data-act="pip" aria-label="Say hello to Pip">${art('pip-plane')}</button>
      <nav class="dock" aria-label="Play and explore">
        <button class="home-side" data-act="passport">${art('passport')}<span>Passport</span></button>
        <button type="button" class="big launch ${resume?'continue':''}" data-act="play">${icon('play')}${resume?'Continue':'Play'}</button>
        <button class="home-side" data-act="games">${art('games')}<span>Mini Games</span></button>
      </nav>
    </div>
    ${bunting()}
    <header class="bar">${playerButton()}<div class="row">${soundButton()}${round('settings','Settings')}</div></header>`);
  if(!saving) toast('Your browser isn’t saving progress. You can still play.',4800);
}
actions.home=home;
actions.pip = el=>{
  document.body.classList.add('started');
  el.classList.remove('hooray');
  void el.offsetWidth;
  el.classList.add('hooray');
  later(()=>el.classList.remove('hooray'),620);
  const greeting=pilot().end?'You’re my favorite co-pilot!':'I’m Pip! Will you help me deliver the mail?';
  toast(greeting,3500);speak(greeting);
};
function refreshSound(){
  const btn=$('[data-act="sound"]',app);
  if(!btn)return;
  btn.title=state.sound?'Mute sound':'Turn sound on';
  btn.setAttribute('aria-label',btn.title);
  btn.setAttribute('aria-pressed',String(state.sound));
  btn.innerHTML=icon(state.sound?'sound':'mute');
}
actions.sound=()=>{
  state.sound=!state.sound;save();stopSpeech();
  refreshSound();
  if(state.sound) tone('tap');
};
function stopSpeech(){ if('speechSynthesis' in window) try{speechSynthesis.cancel();}catch{} }
function speak(text){
  stopSpeech();
  if(document.hidden||!text||!state.sound||!state.voice||!('speechSynthesis' in window)) return;
  try{
    const phrase = new SpeechSynthesisUtterance(text);
    const voices=speechSynthesis.getVoices().filter(v=>v.lang.startsWith('en'));
    phrase.voice=voices.find(v=>v.localService&&/(samantha|karen|daniel|serena|ava|aria)/i.test(v.name))||voices.find(v=>v.localService)||voices[0]||null;
    phrase.lang=phrase.voice?.lang||'en-US';phrase.rate=.89; phrase.pitch=1.06;
    speechSynthesis.speak(phrase);
  }catch{}
}
function tone(kind='tap'){
  if(!state.sound)return;
  try {
    soundContext??=new (window.AudioContext||window.webkitAudioContext)();
    const ctx=soundContext; if(ctx.state==='suspended') ctx.resume().catch(()=>{});
    const notes={tap:[650], ok:[587,880], retry:[385,320],win:[523,659,784,1046],stamp:[160,800]}[kind] || [700];
    const t=ctx.currentTime;
    notes.forEach((freq,i)=>{
      const at=t+i*(kind==='win'?.106:.085),osc=ctx.createOscillator(),env=ctx.createGain();
      osc.type=kind==='stamp'?'triangle':'sine';osc.frequency.value=freq;
      if(kind==='tap'||kind==='stamp')osc.frequency.exponentialRampToValueAtTime(freq*.56,at+.067);
      env.gain.setValueAtTime(.0001,at);
      env.gain.exponentialRampToValueAtTime(.086,at+.008);
      env.gain.exponentialRampToValueAtTime(.0001,at+(kind==='tap'?.085:.34));
      osc.connect(env);env.connect(ctx.destination);osc.start(at);osc.stop(at+.4);
    });
  }catch{}
}
function hideDialog(){if(panel.open)panel.close();}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');
  if(!b||b.disabled)return;
  const fn=actions[b.dataset.act];
  if(!fn)return;
  if(!['sound','choice','match','tile','paint'].includes(b.dataset.act))tone();
  fn(b,e);
});
document.addEventListener('visibilitychange',syncMotion);
panel.addEventListener('close',syncMotion);
motionPreference.addEventListener('change',syncMotion);
document.addEventListener('DOMContentLoaded',home);

function readAloud(text){
  if(!state.sound||!state.voice)return;
  speak(text);
}
