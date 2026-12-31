'use strict';
const GAMES={
  mix:['Surprise flight','pip-plane'],
  find:['Find the flag','letter'],
  paint:['Flag painter','palette'],
  post:['Mail drop','box'],
  pairs:['Matching pairs','cards'],
  tiles:['Flag puzzle','jigsaw'],
  scope:['Flag detective','lens'],
  sky:['Balloon trail','balloon'],
  name:['Name the country','globe']
};
const missions = [
  ['find','post','paint','find','scope','pairs','tiles','find','post','sky','paint','pairs'],
  ['scope','find','paint','sky','tiles','pairs','post','find','scope','sky','paint','pairs'],
  ['tiles','post','paint','find','sky','pairs','scope','find','post','sky','paint','pairs']
];
const similar=['id mc pl', 'ro td ad md', 'nl lu ru si sk', 'ie ci', 'be de', 'au nz','gt hn sv ni','jm tz','it mx','qa bh','fr it','mr pk','za vu','in ne','lb at pe','la kh','bd jp pw','bf gh','sl bg','no is','ve ec co','ng ie','ma vn tn tr','jo ps sd','ee bw','sy iq ye eg','cz ph','gn ml sn cm','us lr my','hr py','bd pw','at lv','md py','af ae','bh qa','pt es','ws tw'];
const flagCodes=Object.keys(COUNTRIES);
const similarFlags=(a,b)=>a===b||similar.some(group=>group.includes(a)&&group.includes(b));
const palette={Red:'#e72138',Blue:'#155add',Yellow:'#ffca03',Green:'#0a9b5b',Orange:'#ff8124'};
function shuffle(list){
  const copy=list.slice();
  for(let i=copy.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [copy[i],copy[j]]=[copy[j],copy[i]];
  }
  return copy;
}
function choicesFor(code,pool){
  const choices=[code];
  for(const option of [...shuffle(pool),...shuffle(REGIONS[regionOf(code)].codes),...shuffle(flagCodes)]){
    if(!choices.some(c=>similarFlags(option,c)))choices.push(option);
    if(choices.length===3)break;
  }
  return shuffle(choices);
}
function skill(c){
  return pilot().book[c] || {wins:0,misses:0,streak:0};
}
function record(c,win){
  const log=skill(c);
  if(win){
    log.wins++;log.streak++;
  }else{log.misses++;log.streak=0;}
  pilot().book[c]=log;
}
const collected = (p=pilot())=>Object.keys(p.book).filter(c=>p.book[c].wins>0);
function needsPractice(c){
  const s=skill(c);
  return s.misses>0 && s.streak<3;
}
// New flags and recent trouble spots come back more often than mastered ones.
function pickPractice(pool,count){
  const weighted=pool.map(code=>{
    const s=skill(code);
    const weight=needsPractice(code)?5:s.wins===0?3:s.streak<3?1.3:.4;
    return {code,rank:Math.pow(Math.random(),1/weight)};
  }).sort((a,b)=>b.rank-a.rank);
  return weighted.slice(0,count).map(entry=>entry.code);
}
let activity=null, practice=null;
function playLetter(){
  const p=pilot();
  const codes=storyFlags(p.chapter), idx=Math.floor(p.step/2);
  const code=codes[idx];
  const kind=missions[p.chapter%3][p.step];
  const pool=codes.slice(idx<3?0:3,idx<3?3:6);
  beginRound(kind,code,pool,false);
}
function startPractice(kind,region=-1,focus=''){
  const pool=region===-1?flagCodes:region===-2?flagCodes.filter(needsPractice):REGIONS[region].codes;
  const allowed=kind==='paint'?pool.filter(c=>PARTS[c][2]):pool;
  if(!allowed.length)return gameMenu(-1);
  const targets=focus?[focus]:pickPractice(allowed,kind==='pairs'?2:5);
  const mix=shuffle(Object.keys(GAMES).filter(k=>k!=='mix'&&k!=='name'));
  const rounds=targets.map((code,j)=>{
    let game=kind==='mix'?mix[j]:kind;
    if(game==='paint'&&!PARTS[code][2])game='find';
    return {kind:game,code};
  });
  practice={region,pool,rounds,kind,index:0,answers:[],focus};
  nextPractice();
}
function nextPractice(){
  const {kind,code}=practice.rounds[practice.index];
  beginRound(kind,code,practice.pool,true);
}
function beginRound(kind,code,pool,quick){
  const p=pilot(),region=regionOf(code);
  const step=quick?practice.index:p.step;
  const options=choicesFor(code,pool);
  activity={kind,code,options,quick,step,region,misses:0,done:false,help:false,busy:false};
  const arena=boards[kind](activity);
  const top=quick?GAMES[kind][0]:REGIONS[region].name;
  const total=quick?practice.rounds.length:6;
  const progress=quick?step:Math.floor(step/2);
  screen('game',`
    <header class="bar">
      ${round('leaveGame',quick?'Back to mini games':'Flight map','back')}
      <div class="meter" role="group" aria-label="${top}. ${progress} of ${total} completed">
        <div class="flight-label">${top}</div>
        <div class="meter-dots">${Array.from({length:total},(_,j)=>`<span class="dot ${j===progress?'current':j<progress?'filled':''}">${j<progress?icon('yes'):!quick&&j===progress&&step%2?icon('star'):''}</span>`).join('')}</div>
      </div>
      <div class="row">${soundButton()}${round('settings','Pause game','pause')}</div>
    </header>
    <section class="game-body ${kind}">
      <h1 class="stroked ${activity.question.length>29?'long':''}">${esc(activity.question)}</h1>
      <div class="arena">${arena}</div>
    </section>
    <footer class="guide">
      <button class="say" data-act="repeat">
        ${art('pip','','guide-face')}<span class="speech"><span class="words">${esc(activity.instruction)}</span>${icon('sound')}</span>
        <span class="sr">Repeat the instructions</span>
      </button>
      <span class="sr" role="status" id="guide-update"></span>
      <button class="cream hint" data-act="hint" aria-label="Show a hint">${icon('bulb')}<span>Hint</span></button>
    </footer>
  `,'land-'+region);
  if(kind==='post')enableMailDrag();
  actions.repeat();
}
actions.leaveGame=()=>activity.quick?gameMenu(practice.region):showMap();
actions.repeat=()=>{
  const a=activity;
  const words=$('.words')?.textContent;
  readAloud((a.done?'':a.question+'. ')+words);
};
function setGuide(text,read=true){
  const words=$('.words');
  if(words){
    words.textContent=text;
    $('#guide-update').textContent=text;
  }
  if(read)speak(text);
}
function pointTo(button){
  if(!button)return;
  $$('.suggest').forEach(el=>el.classList.remove('suggest'));
  button.classList.add('suggest');
}
function markMistake(btn,text){
  const a=activity;
  if(a.done||a.busy)return;
  tone('retry');a.misses++;
  record(a.code,false);save();
  btn.classList.remove('oops');
  void btn.offsetWidth;
  btn.classList.add('oops');
  later(()=>btn.classList.remove('oops'),480);
  if(a.misses>=2)showHint();
  else setGuide(text);
}
function showHint(){
  const a=activity;
  if(a.done||a.busy)return;
  a.help=true;
  let el,words=CLUES[a.code];
  if(a.kind==='pairs'){
    const remaining=$$('.pair:not(.won)');
    const target=a.first||remaining[0];
    if(target){
      el=remaining.find(b=>b!==target && b.dataset.code===target.dataset.code);
      words=`Cards ${+target.dataset.pos+1} and ${+el.dataset.pos+1} match.`;
      pointTo(el);target.classList.add('suggest');
      setGuide(words);
    }
    return;
  }else if(a.kind==='tiles'){
    const next=a.order[a.placed];
    el=$$('.tile:not(:disabled)').find(b=>a.order[+b.dataset.index]===next);
    const slot=piecePositions(a.code)[a.placed];
    words=`Put piece ${el.dataset.number} in the ${slot} space.`;
  }else if(a.kind==='paint'){
    el=$('button[data-paint="'+PARTS[a.code][2]+'"]');
    words='Try '+PARTS[a.code][2].toLowerCase()+'. '+words;
  }else if(a.kind==='sky'){
    const c=a.sequence[a.at];
    el=$('.choice[data-code="'+c+'"]');
    words='Next stop, '+flagName(c)+'.';
  }else{
    el=$('.choice[data-code="'+a.code+'"]');
    if(a.kind==='name')words='It’s '+flagName(a.code)+'.';
  }
  pointTo(el);
  setGuide(words);
}
actions.hint=()=>showHint();
function finishRound(btn){
  const a=activity,p=pilot();
  if(a.done)return;
  a.done=true;
  $$('.suggest').forEach(el=>el.classList.remove('suggest'));
  if(btn)btn.classList.add('correct');
  $$('.arena button').forEach(b=>b.disabled=true);
  const delivered=!a.quick&&a.step%2===1;
  const last=a.quick?practice.index===practice.rounds.length-1:a.step===11;
  if(a.quick){
    practice.answers.push(a.code);
  }else{
    p.step++;
  }
  record(a.code,true);
  if(!a.misses&&!a.help) {
    // A successful recall counts only once per round.
    const s=p.book[a.code];
    s.clean=(s.clean||0)+1;
  }else p.book[a.code].streak=0;
  save();
  if(a.quick||delivered){
    const title=$('.flight-label').textContent;
    const total=$$('.meter .dot').length;
    const completed=a.quick?practice.answers.length:Math.floor(p.step/2);
    $('.meter').setAttribute('aria-label',`${title}. ${completed} of ${total} completed`);
  }
  const dot=$('.dot.current');
  if(dot){
    dot.classList.add('filled');dot.innerHTML=icon(delivered||a.quick?'yes':'star');
  }
  const cue=delivered?`Delivered to ${countryName(a.code)}!`:`${flagName(a.code)}! ${['You got it!','Great flying!','That’s it!'][a.step%3]}`;
  setGuide(cue);tone(delivered?'stamp':'ok');
  if(delivered||last)celebrate();
  const label=last?(a.quick?'Finish':'Meet '+stops[p.chapter][2]):'Next';
  const hint=$('.hint');
  if(hint)hint.outerHTML=`<button class="big proceed" data-act="advance">${label} ${icon('right')}</button>`;
  const next=$('.proceed');
  if(next&&document.body.matches(':focus-within')&&document.activeElement.matches(':focus-visible'))next.focus();
  if(!last&&!delivered&&state.auto)later(()=>{
    if(!paused())advanceRound();
  },state.sound&&state.voice?2700:1800,true);
}
function advanceRound(){
  if(!activity?.done||page!=='game')return;
  clearPending();
  if(activity.quick){
    practice.index++;
    if(practice.index===practice.rounds.length)return showResults();
    nextPractice();
  }else if(pilot().step>=12)story('visits',pilot().chapter);
  else playLetter();
}
actions.advance=advanceRound;
function choice(c,inside,extra=''){
  return `<button class="choice ${extra}" data-act="choice" data-code="${c}" aria-label="${esc(flagName(c))}">${inside}</button>`;
}
function cards(codes){
  return `<div class="cards">${codes.map(c=>choice(c,`<span class="stamp">${flag(c,'')}</span>`,'flag-choice')).join('')}</div>`;
}
function triplet(a,kind){
  if(kind==='scope'){
    a.question='Which flag is this?';
    a.instruction='Use the little detail in the lens.';
    return `<div class="spyglass"><div class="spy-window">${flag(a.code,CLUES[a.code])}</div></div>${cards(a.options)}`;
  }
  a.question='Find the flag of '+countryName(a.code);
  a.instruction=CLUES[a.code];
  return cards(a.options);
}
function piecePositions(code){
  return PARTS[code][1][0]==='x'?['left','middle','right']:['top','middle','bottom'];
}
const boards={
  find:a=>triplet(a,'find'),
  scope:a=>triplet(a,'scope'),
  name(a){
    a.question='Which country is it?';
    a.instruction='Tap the name that goes with this flag.';
    return `<div class="sample">${flag(a.code,CLUES[a.code])}</div>
      <div class="names">${a.options.map(c=>choice(c,flagName(c),'cream')).join('')}</div>`;
  },
  paint(a){
    a.question='Paint the flag of '+countryName(a.code);
    const answer=PARTS[a.code][2];
    const colors=shuffle([answer,...shuffle(Object.keys(palette).filter(c=>c!==answer)).slice(0,2)]);
    a.instruction='Which color goes in the gray part?';
    return `<div class="sample painting"><img class="flag" src="assets/paint/${a.code}.svg" alt="${esc(flagName(a.code))} with one missing color"></div>
      <div class="palette">${colors.map(n=>`<button class="paint-pot" style="--color:${n===answer?PARTS[a.code][3]:palette[n]}" data-act="paint" data-paint="${n}"><span class="paint-tin"></span><span class="pot-name">${n}</span></button>`).join('')}</div>`;
  },
  post(a){
    a.question='Mail for '+countryName(a.code);
    a.instruction='Drag the letter or tap the matching mailbox.';
    return `<button class="envelope" data-act="repeat" aria-label="Letter for ${esc(flagName(a.code))}">${flag(a.code)}</button>
      <div class="boxes">${a.options.map(c=>choice(c,art('box')+`<span>${flag(c,'')}</span>`,'postbox')).join('')}</div>`;
  },
  sky(a){
    a.question='Follow the flags';
    a.instruction='Tap the balloons in the order shown.';
    a.sequence=shuffle(a.options);
    a.at=0;
    return `<div class="sequence">${a.sequence.map(c=>`<span>${flag(c)}</span>`).join(icon('right'))}</div>
      <div class="balloons">${a.options.map(c=>choice(c,art('balloon')+`<span>${flag(c,'')}</span>`,'aerostat')).join('')}</div>`;
  },
  pairs(a){
    a.question='Find the matching pairs';
    a.instruction='Turn over two cards. Can you find twins?';
    a.first=null;a.count=0;
    const deck=shuffle(a.options.concat(a.options));
    return `<div class="pairs-grid">${deck.map((c,i)=>`<button class="pair" data-act="match" data-code="${c}" data-pos="${i}" aria-label="Card ${i+1}, face down">
      <span class="face-down">${icon('star')}</span><span class="face-up">${flag(c,'')}</span>
      <span class="piece-number" aria-hidden="true">${i+1}</span></button>`).join('')}</div>`;
  },
  tiles(a){
    a.question='Build the flag of '+countryName(a.code);
    const [ratio,parts]=PARTS[a.code];
    a.order=parts.slice(1);a.placed=0;
    a.instruction=parts[0]==='x'?'Tap the pieces from left to right.':'Tap the pieces from top to bottom.';
    let order=shuffle([0,1,2]);
    if(order.every((n,i)=>a.order[n]===a.order[i]))order.push(order.shift());
    const piece=i=>`<span class="strip" style="--index:${i}">${flag(a.code,'')}</span>`;
    return `<div class="cutouts axis-${parts[0]}" style="--ratio:${ratio}">
      <div class="outline">${[0,1,2].map(i=>`<div class="cell ${i===0?'next-cell':''}">${piece(i)}</div>`).join('')}</div>
      <div class="tray">${order.map((i,j)=>`<button class="tile" data-index="${i}" data-number="${j+1}" data-act="tile" aria-label="Piece ${j+1}, ${piecePositions(a.code)[j]}">${piece(i)}<span class="piece-number" aria-hidden="true">${j+1}</span></button>`).join('')}</div>
      </div>`;
  }
};
actions.choice=btn=>{
  const a=activity;
  if(a.done||a.busy)return;
  const c=btn.dataset.code;
  if(a.kind==='sky'){
    const keyboard=btn.matches(':focus-visible');
    if(c!==a.sequence[a.at])return markMistake(btn,'Next, find '+countryName(a.sequence[a.at])+'.');
    $$('.sequence span')[a.at].classList.add('arrived');
    btn.classList.remove('suggest');btn.classList.add('arrived');btn.disabled=true;
    a.at++;if(a.at<3){
      if(keyboard)$('.aerostat:not(:disabled)').focus();
      tone('ok');setGuide('Now fly to '+countryName(a.sequence[a.at])+'.');return;
    }
    finishRound();return;
  }
  if(c!==a.code){
    const answer=flagName(c);
    const help=a.kind==='post'?'Match the flag on the letter.':a.kind==='name'?CLUES[a.code]:CLUES[a.code];
    markMistake(btn,(a.kind==='name'?'Try again. ':'That’s '+answer+'. ')+help);return;
  }
  if(a.kind==='post')deliverLetter(btn);
  if(a.kind==='scope')$('.spy-window').classList.add('uncropped');
  finishRound(btn);
};
actions.paint=btn=>{
  const a=activity;
  if(a.done)return;
  if(btn.dataset.paint!==PARTS[a.code][2])return markMistake(btn,CLUES[a.code]);
  $('.painting img').src=`assets/flags/${a.code}.svg`;
  $('.painting img').alt=flagName(a.code);
  $('.painting').classList.add('painted');
  finishRound(btn);
};
actions.tile=btn=>{
  const a=activity;
  if(a.done)return;
  if(a.order[+btn.dataset.index]!==a.order[a.placed])return markMistake(btn,`Find the piece for the ${piecePositions(a.code)[a.placed]} space.`);
  const keyboard=btn.matches(':focus-visible');
  btn.classList.remove('suggest');btn.disabled=true;
  const cell=$$('.cell')[a.placed];
  cell.classList.remove('next-cell');cell.classList.add('placed');
  a.placed++;
  if(a.placed===3)return finishRound();
  if(keyboard)$('.tile:not(:disabled)').focus();
  $$('.cell')[a.placed].classList.add('next-cell');
  setGuide('Now the '+(a.placed===1?'middle':'last')+' piece.',false);
  tone('ok');
};
actions.match=btn=>{
  const a=activity;
  if(a.done||a.busy||a.first===btn||btn.disabled)return;
  $$('.suggest').forEach(el=>el.classList.remove('suggest'));
  const c=btn.dataset.code;
  btn.classList.add('up');btn.setAttribute('aria-label',`Card ${+btn.dataset.pos+1}, ${flagName(c)}`);
  setGuide(flagName(c));
  if(!a.first){a.first=btn;tone();return;}
  const f=a.first;a.first=null;
  if(f.dataset.code===c){
    const keyboard=btn.matches(':focus-visible');
    a.count++;
    for(const card of [f,btn]){card.classList.add('won');card.disabled=true;}
    if(a.count===3)return finishRound();
    if(keyboard)$('.pair:not(:disabled)').focus();
    tone('ok');setGuide(flagName(c)+'! A pair!');
  }else{
    a.busy=true;
    tone('tap');
    later(()=>{
      for(const card of [f,btn]){
        card.classList.remove('up');
        card.setAttribute('aria-label','Card '+(+card.dataset.pos+1)+', face down');
      }
      setGuide('Keep looking for a pair.',false);a.busy=false;
    },1200);
  }
};
function enableMailDrag(){
  const letter=$('.envelope');
  let start=null,dragged=false;
  const target=e=>document.elementFromPoint(e.clientX,e.clientY)?.closest('.postbox');
  letter.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||activity.done||e.button!==0)return;
    start={x:e.clientX,y:e.clientY};dragged=false;
    letter.setPointerCapture(e.pointerId);
  });
  letter.addEventListener('pointermove',e=>{
    if(!start||!e.isPrimary)return;
    const x=e.clientX-start.x,y=e.clientY-start.y;
    if(Math.hypot(x,y)<6&&!dragged)return;
    dragged=true;
    letter.style.translate=`${x}px ${y}px`;
    letter.classList.add('dragged');
    const box=target(e);
    $$('.postbox').forEach(b=>b.classList.toggle('over',b===box));
  });
  function release(e){
    if(!start||!e.isPrimary)return;
    const box=target(e);
    start=null;letter.classList.remove('dragged');
    letter.style.translate='';
    $$('.over').forEach(b=>b.classList.remove('over'));
    if(dragged&&box&&e.type==='pointerup')actions.choice(box);
  }
  letter.addEventListener('pointerup',release);
  letter.addEventListener('pointercancel',release);
  letter.addEventListener('click',e=>{if(dragged){e.preventDefault();e.stopPropagation();dragged=false;}});
}
function deliverLetter(btn){
  const letter=$('.envelope');
  if(!reduced()){
    const from=letter.getBoundingClientRect(),to=btn.getBoundingClientRect();
    letter.style.setProperty('--drop-x',to.x+to.width/2-from.x-from.width/2+'px');
    letter.style.setProperty('--drop-y',to.y+to.height*.37-from.y-from.height/2+'px');
    letter.classList.add('delivered');
    letter.onanimationend=letter.onanimationcancel=()=>letter.classList.remove('delivered');
  }
  letter.disabled=true;
}
function showResults(){
  const answers=practice.answers;
  screen('results',`
    <header class="bar">${round('home','Home')}${soundButton()}</header>
    <div class="centered">
      <h1 class="stroked">Well flown!</h1>
      <div class="results-stamps">${answers.map(c=>`<button class="score-stamp" data-act="flag" data-code="${c}">${flag(c,'')}<span>${flagName(c)}</span></button>`).join('')}</div>
      <div class="row wrap"><button class="cream" data-act="backPractice">${icon('games' in icons?'games':'back')} Mini Games</button>${caption('again','Play again','replay')}</div>
    </div>`);
  tone('win');speak('Well flown! Your flags are in your passport.');celebrate();
}
actions.again=()=>startPractice(practice.kind,practice.region,practice.focus);
actions.backPractice=()=>gameMenu(practice.region);
