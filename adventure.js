'use strict';
// Each page is short enough for one spoken turn. The child controls its pace.
const opening = [
  ['waiting','The empty mailbox','Every morning, Pip delivered letters to everyone. And every morning, he peeked inside his own mailbox. Empty. Again.'],
  ['rain','Splish. Splash. SPLAT!','Rain poured through the post office roof. The ink ran off every address! “Oh, crumbs,” said Pip. “Where does all this mail go?”'],
  ['secret','The golden letter','“The flag stamps are still here! You find the countries. I’ll fly.” Pip held up one last letter. No flag. Just a heart. “Who gets this one?”']
];
const visits=[
  ['asia','Mina’s secret','“A gold letter?” Mina winked. “It’s for the friend who flew me home when I was lost.” She slipped you a little piece of a picture.'],
  ['africa','A lake in the mail','“That friend sent me a whole lake!” said Kito. “In the mail?” Pip gasped. “On a postcard, silly!” Kito gave you another piece.'],
  ['europe','A very good guess','Bea had a third piece. “I can tell you one thing. Our friend has wings.” Pip pointed to the sky. “You’re looking for an owl!”'],
  ['north','Two noisy wings','“The wings are red,” said Maple. “And they go BRRRRR!” Pip frowned. “A very loud chicken?” Maple giggled and handed you a piece.'],
  ['south','Mind the tail','“Our friend has a stripy tail,” whispered Luz. Pip tucked his tail away. “A flying tiger! You’d better knock before we go in.”'],
  ['oceania','One last piece','“Our friend checks the mailbox every morning,” said Sunny. “It’s always empty.” Pip went very quiet. Sunny gave you the last piece.']
];
const ending=[
  ['invitation','Special delivery!','“Dear Pip, you bring us all our letters. Today, it’s our turn. Come to a picnic at your mailbox. Bring your co-pilot!”'],
  ['picnic','First class friends','There was a place for you, too. And in the morning, when Pip checked his mailbox, he found six crumbs and a note. “Same time tomorrow?”']
];
const stops = [
  [71,34,'Mina'],[54.2,53.2,'Kito'],[52.5,25,'Bea'],
  [25.3,28.5,'Maple'],[34.4,59.3,'Luz'],[82.4,65,'Sunny']
];
const routePaths=['M710 340Q710 550 542 532','M542 532Q453 392 525 250',
  'M525 250Q369 69 253 285','M253 285Q166 528 344 593','M344 593C487 850 653 888 824 650'];
const order=[2,3,0,5,1,4];
let storyState, mapFocus=0;
function caption(action,words,arrow='right'){
  return `<button class="big" data-act="${action}">${words}${icon(arrow)}</button>`;
}
function story(seq='opening',i=0,replay=false){
  storyState={seq,i,replay};
  const intro=seq==='opening',visit=seq==='visits';
  const pages=intro?opening:visit?visits:ending;
  const [picture,title,words]=pages[i];
  const last=i===pages.length-1;
  const nextLabel=visit?'See the clue':!last?'Next':intro?'Let’s fly!':'My reward';
  const nextPic=pages[i+1]?.[0];
  screen('story',`
    <img class="story-art" src="${ART+picture}.webp" alt="">
    <header class="bar">
      <div class="row">${round('leaveStory',intro&&!replay?'Home':'Flight map',intro&&!replay?'home':'back')}
      ${intro&&!last?`<button class="cream skip" data-act="skipStory">Skip story ${icon('right')}</button>`:''}</div>
      ${soundButton()}
    </header>
    <div class="story-copy">
      <div class="story-text">
        <h1>${esc(title)}</h1>
        <p>${esc(words)}</p>
      </div>
      <div class="story-buttons">
        ${!visit&&i?round('prevStory','Previous page','back'):''}
        ${round('readStory','Read again','sound')}
        ${caption('nextStory',nextLabel)}
      </div>
    </div>
    ${intro?`<div class="pages" role="img" aria-label="Page ${i+1} of 3">${pages.map((_,j)=>`<i class="${i===j?'current':''}"></i>`).join('')}</div>`:''}
    `,picture);
  if(nextPic && !visit) new Image().src=ART+nextPic+'.webp';
  actions.readStory();
}
actions.readStory=()=>readAloud($('.story-text p').textContent);
actions.prevStory=()=>story(storyState.seq,storyState.i-1,storyState.replay);
actions.leaveStory=()=>storyState.seq==='opening'&&!storyState.replay?home():showMap();
actions.skipStory=()=>{
  pilot().hasRead=true;save();showMap();
};
actions.nextStory=()=>{
  const {seq,i,replay}=storyState;
  if(seq==='opening'){
    if(i<opening.length-1)story(seq,i+1,replay);else actions.skipStory();
  }else if(seq==='visits'){
    if(!replay && pilot().chapter===i){
      pilot().chapter++;pilot().step=0;save();
    }
    reveal(i,replay);
  }else if(i<ending.length-1)story(seq,i+1,replay);
  else reward();
};
actions.play=()=>pilot().hasRead?showMap():story();
actions.reread=()=>story('opening',0,true);
function progress(i){
  const p=pilot();
  if(i<p.chapter)return 6;
  return i===p.chapter?Math.floor(p.step/2):0;
}
function showMap(index=pilot().chapter){
  const p=pilot();
  mapFocus=Math.max(0,Math.min(5,index));
  const done=p.chapter===6;
  const title=done?(p.end?'See picnic':'Deliver letter'):p.step>=12?'Meet '+stops[p.chapter][2]:'Fly to '+REGIONS[p.chapter].name;
  screen('map',`
    <div class="map-board">
      <img class="atlas" src="assets/art/atlas.webp" alt="World map">
      <svg class="air-route" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">${routePaths.map((d,j)=>`<path d="${d}" class="${p.chapter>j?'flown':''}"/>`).join('')}</svg>
      ${stops.map(([x,y],i)=>{
        const locked=i>p.chapter,current=i===p.chapter;
        const label=locked?'Unlock after '+REGIONS[i-1].name:`${progress(i)} / 6 letters`;
        return `<button class="stop ${current?'here':locked?'locked':'cleared'}" data-act="stop" data-i="${i}" style="--x:${x}%;--y:${y}%" aria-label="${REGIONS[i].name} ${label}">
          <span class="pin">${current?art('pip'):locked?icon('lock'):icon('yes')}</span>
          <span class="stop-name">${REGIONS[i].name}</span>
          ${current?`<span class="stop-count">${progress(i)} / 6</span>`:''}
        </button>`;
      }).join('')}
      <img class="compass" src="assets/art/compass.webp" alt="">
    </div>
    <header class="bar">
      <div class="row">${round('home','Home')}${round('reread','Read the opening again','replay')}</div>
      <h1 class="stroked">Flight map</h1>
      <div class="row">${soundButton()}${round('settings','Settings')}</div>
    </header>
    <aside class="mobile-route" aria-label="Flight stamps">${storyFlags(mapFocus).map((c,j)=>`<button class="${progress(mapFocus)>j?"stamped":""}" data-act="flag" data-code="${c}">${flag(c)}</button>`).join("")}</aside>
    <footer class="map-dock">
      <div class="row"><button class="map-tool" data-act="passport" aria-label="Passport">${art('passport')}</button><button class="map-tool" data-act="games" aria-label="Mini Games">${art('games')}</button></div>
      <button data-act="takeoff" class="big">${icon('play')}${title}</button>
      <button class="cream clue-chip" data-act="clues" aria-label="${p.chapter} / 6 mystery picture pieces">${art('letter')} ${p.chapter} / 6</button>
    </footer>
  `,'atlas');
}
actions.map=()=>showMap();
actions.takeoff=()=>{
  const p=pilot();
  if(p.chapter===6) return p.end?story('ending',0,true):reveal(5);
  if(p.step>=12)return story('visits',p.chapter);
  playLetter();
};
actions.stop=el=>{
  const i=+el.dataset.i;
  mapFocus=i;
  if(i===pilot().chapter)return actions.takeoff();
  const locked=i>pilot().chapter;
  openPanel(REGIONS[i].name,`
    <div class="stop-menu">
      <div class="six-flags">${storyFlags(i).map(c=>`<button data-act="flag" data-code="${c}">${flag(c,'')}<span>${flagName(c)}</span></button>`).join('')}</div>
      <p>${locked?'Deliver the letters in '+REGIONS[i-1].name+' to unlock this flight. You can practice now.':'Six letters delivered! Come back for a game or read the story again.'}</p>
      <div class="row wrap">
        ${locked?'':`<button class="cream" data-act="readVisit">${icon('replay')} Read again</button>`}
        ${caption('practiceRegion','Practice')}
      </div>
    </div>`);
};
actions.readVisit=()=>story('visits',mapFocus,true);
actions.practiceRegion=()=>gameMenu(mapFocus);
function puzzle(count,animate=false){
  return `<div class="puzzle" role="img" aria-label="Picture puzzle, ${count} of 6 pieces found">
    ${[0,1,2,3,4,5].map(i=>{
      const n=order.indexOf(i);
      return `<div class="piece ${count>n?'found':''} ${animate&&n===count-1?'new':''}" style="--px:${i%3*50}%;--py:${Math.floor(i/3)*100}%">${count>n?'':icon('star')}</div>`;
    }).join('')}
  </div>`;
}
actions.clues=()=>reveal(pilot().chapter-1,true);
let revealState;
function reveal(i,replay=false){
  const n=i+1;
  const complete=n===6;
  revealState={i,replay};
  const title=complete?'It’s Pip!':n===0?'The golden letter':`Clue ${n} of 6`;
  const words=complete?'“For me?” whispered Pip. He’d never had a letter before. This time, you get to deliver it.':
    n===0?'Who is the letter for? Finish a flight to uncover a piece of the picture.':`${stops[i][2]} gave you a piece of the picture. Can you guess who the letter is for?`;
  screen('reveal',`
    <header class="bar">${round('map','Back to the map','back')}${soundButton()}</header>
    <div class="centered">
      <h1 class="stroked">${title}</h1>
      ${puzzle(n,!replay)}
      <p class="paper-note">${words}</p>
      <div class="row">${complete?`<button class="big give" data-act="give">${art('letter')}Give Pip the letter</button>`:caption('map','Flight map')}</div>
    </div>`);
  speak(title+'. '+words);
  if(!replay){tone('win');celebrate();}
}
actions.give=()=>story('ending',0,revealState.replay);
function reward(){
  const p=pilot();
  p.end=true;save();
  screen('reward',`
    <header class="bar">${round('home','Home')}${soundButton()}</header>
    <div class="centered">
      <h1 class="stroked${p.name.length>10?' long-name':''}">You did it, <bdi>${esc(p.name)}</bdi>!</h1>
      <div class="medal"><span>${icon('star')} ${icon('star')} ${icon('star')}</span>${art(faces[p.face])}<b>World Pilot</b></div>
      <button class="big give" data-act="letter">${art('letter')}A letter for you ${icon('right')}</button>
      <div class="row"><button class="cream" data-act="passport">Passport</button><button class="cream" data-act="games">Mini Games ${icon('play')}</button></div>
    </div>`,'picnic');
  celebrate();tone('win');speak('You did it! Thirty-six flag stamps and one very happy mail pilot. There’s a letter for you!');
}

// A personal return letter, kept with this player's passport after the picnic.
const returnLetter=[
  'This morning I flew right past my mailbox. I wanted to put something in yours.',
  'You helped me deliver 36 letters. I thought the best part would be getting one of my own. It was having you in the seat beside me.',
  'P.S. I sent you a cookie, too. If you find only crumbs, blame the bumpy landing!'
];
actions.letter=()=>{
  if(!pilot().end)return;
  const routes=REGIONS.map((r,i)=>`<div class="souvenir-row"><h3>${r.name}</h3>${storyFlags(i).map(c=>`<span>${flag(c,'')}${esc(flagName(c))}</span>`).join('')}</div>`).join('');
  openPanel('A letter from Pip',`
    <article class="airmail">
      <div class="return-address">${art('logo','Flag Quest')}<span>World Pilot</span>${art('pip-plane')}</div>
      <h3>Dear <bdi>${esc(pilot().name)}</bdi>,</h3>
      <p>${returnLetter[0]}</p>
      <p>${returnLetter[1]}</p>
      <p class="signature">Your friend, <b>Pip</b> ${icon('heart')}</p>
      <p class="postscript">${returnLetter[2]}</p>
      <section class="souvenir"><h2>My 36 flight stamps</h2>${routes}</section>
    </article>
    <div class="row letter-tools">
      ${round('readLetter','Read letter again','sound')}
      ${typeof window.print==='function'?'<button class="cream" data-act="printLetter">Print letter</button>':''}
      <button class="big" data-act="dismiss">Done ${icon('yes')}</button>
    </div>`,'mail-panel');
  $('.sheet',panel).append($('.letter-tools',panel));
  $('.panel-body',panel).tabIndex=0;
  actions.readLetter();
};
// Device voices may run online. Keep the player's nickname out of speech requests.
actions.readLetter=()=>readAloud(`Dear co-pilot. ${returnLetter[0]} ${returnLetter[1]} Your friend, Pip. ${returnLetter[2]}`);
actions.printLetter=async()=>{
  stopSpeech();
  await Promise.all($$('img',panel).map(image=>image.decode().catch(()=>{})));
  if(panel.open&&panel.classList.contains('mail-panel'))window.print();
};
function celebrate(){
  if(reduced()||paused())return;
  const paper=$('#confetti');
  for(let i=0;i<50;i++){
    const bit=document.createElement('i');
    bit.style.cssText=`position:absolute;width:${6+Math.random()*8}px;height:${8+Math.random()*11}px;border-radius:${i%3===0?'50%':'2px'};background:${['#ffc812','#fe6943','#97ef4f','#89f9ff','#fff','#ff70cc'][i%6]};top:-4vh;left:${Math.random()*100}%`;
    bit.style.setProperty('--drift',Math.random()*20-10+'vw');
    bit.style.setProperty('--spin',400+Math.random()*580+'deg');
    bit.style.animationDuration=1450+Math.random()*1200+'ms';
    bit.style.animationDelay=Math.random()*490+'ms';
    bit.onanimationend=()=>bit.remove();
    paper.appendChild(bit);
  }
}
