'use strict';
const nameSort=(a,b)=>flagName(a).localeCompare(flagName(b),'en');
const stamps = p=>collected(p).length;
let bookFrom='home',gameFrom='home';
let passport={region:-1,earned:false,query:'',offset:0};
let viewer=null;
function returnTo(screenName){
  if(screenName==='map')showMap();
  else if(screenName==='passport')showPassport();
  else if(screenName==='reward')reward();
  else home();
}
function openPanel(title,content,style=''){
  stopSpeech();
  panel.className=style;
  panel.innerHTML=`<div class="sheet">
    <div class="panel-header">
      <h2 id="panel-title" tabindex="-1">${esc(title)}</h2>
      ${round('dismiss','Close','close')}
    </div>
    <div class="panel-body">${content}</div>
  </div>`;
  if(!panel.open)panel.showModal();
  syncMotion();
  panel.scrollTop=0;
  $('#panel-title').focus({preventScroll:true});
}
actions.dismiss=()=>{stopSpeech();hideDialog();};
panel.addEventListener('cancel',()=>stopSpeech());
panel.addEventListener('click',e=>{if(e.target===panel)actions.dismiss();});
function toolbar(back,heading,extra=''){
  return `<header class="bar">${round(back,'Go back','back')}<h1 class="stroked">${esc(heading)}</h1>
    <div class="row">${extra}${soundButton()}</div></header>`;
}
function regionSelect(selected,practiceMode=false){
  const extra=practiceMode&&flagCodes.some(needsPractice)?'<option value="-2">Try these again</option>':'';
  return `<label class="region-select">
    ${art('globe')}
    <select aria-label="Choose a region" id="region">
      <option value="-1">Whole world</option>
      ${extra}
      ${REGIONS.map((r,i)=>`<option value="${i}">${r.name}</option>`).join('')}
    </select>${icon('down')}
  </label>`.replace(`value="${selected}"`,`value="${selected}" selected`);
}
function gameMenu(region=-1){
  if(page==='map'||page==='home'||page==='reward'||page==='passport')gameFrom=page;
  if(region===-2&&!flagCodes.some(needsPractice))region=-1;
  screen('arcade',`
    ${toolbar('exitGames','Mini Games')}
    <div class="menu-area">
      ${regionSelect(region,true)}
      <div class="arcade-grid">
        ${Object.entries(GAMES).map(([kind,[title,pic]])=>`
          <button class="game-pick ${kind}" data-act="startGame" data-kind="${kind}">
            ${art(pic)}<span>${title}</span>
          </button>`).join('')}
      </div>
    </div>`);
  function updateGames(){
    const subset=+$('#region').value===-2?flagCodes.filter(needsPractice):flagCodes;
    $('.game-pick.paint').disabled=!subset.some(c=>PARTS[c][2]);
    if($('.game-pick.paint').disabled)$('.game-pick.paint').title='Select a different region to paint a flag.';
  }
  updateGames();
  $('#region').onchange=updateGames;
}
actions.games=()=>gameMenu();
actions.exitGames=()=>returnTo(gameFrom);
actions.startGame=btn=>startPractice(btn.dataset.kind,+$('#region').value);
function showPassport(){
  const count=stamps(pilot());
  const letter=pilot().end?`<button class="round letter-link" data-act="letter" aria-label="Read your letter from Pip">${art('letter')}</button>`:'';
  screen('passport',`
    ${toolbar('exitBook','My Passport',letter)}
    <section class="album">
      <div class="book-nav">
        <div class="stamp-count">${art('passport')}<span>${count} / 195</span></div>
        <div class="book-filter">
          <button aria-pressed="${!passport.earned}" data-act="allFlags">All flags</button>
          <button aria-pressed="${passport.earned}" data-act="earned">My stamps</button>
        </div>
        ${regionSelect(passport.region)}
        <label class="search">${icon('search')}<input type="search" autocomplete="off" spellcheck="false" id="search" placeholder="Find a country" aria-label="Find a country" value="${esc(passport.query)}"></label>
      </div>
      <div id="stamp-list" tabindex="0" role="region" aria-label="Country flags"></div>
    </section>`);
  $('#region').onchange=e=>{passport.region=+e.target.value;fillBook();};
  $('#search').oninput=e=>{passport.query=e.target.value;fillBook();};
  fillBook(passport.offset);
}
const synonyms={us:'usa america',gb:'uk britain great britain',ae:'uae',ci:'cote divoire ivory coast',mm:'burma',kr:'korea',tl:'east timor',cd:'drc dr congo',cz:'czech republic',tr:'turkiye',sz:'swaziland',cv:'cape verde',va:'holy see',ps:'state of palestine'};
function bookCodes(){
  const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’.-]/g,'').trim();
  const query=normalize(passport.query);
  const codes=passport.region===-1?flagCodes:REGIONS[passport.region].codes;
  return codes.filter(c=>(!passport.earned||skill(c).wins>0) &&
    (!query || normalize(flagName(c)).includes(query)||normalize(synonyms[c]||'').includes(query)||c===query)).sort(nameSort);
}
function fillBook(scroll=0){
  const list=$('#stamp-list');
  const codes=bookCodes();
  list.innerHTML=codes.length?`<div class="stamp-grid">
    ${codes.map(c=>{
      const won=skill(c).wins>0;
      return `<button class="collectible ${won?'collected':''}" data-act="flag" data-code="${c}" aria-label="${esc(flagName(c))}${won?', stamp collected':''}">
        <img class="flag" src="assets/flags/${c}.svg" alt="" loading="lazy">
        <span>${flagName(c)}</span>${won?icon('star'):''}</button>`;
    }).join('')}
  </div>`:`<div class="empty">
    ${art('letter')}
    <h2>${passport.earned&&!passport.query?'No stamps here yet':'No matching flags'}</h2>
    <p>${passport.earned&&!passport.query?'Play a game to earn your first stamp here.':'Try a new name or a different region.'}</p>
    <button class="cream" data-act="clearFilter">See all flags</button>
  </div>`;
  list.scrollTop=scroll;
  list.onscroll=()=>{passport.offset=list.scrollTop;};
}
actions.passport=()=>{
  bookFrom=page;
  passport={region:-1,earned:false,query:'',offset:0};
  showPassport();
};
actions.exitBook=()=>returnTo(bookFrom);
function filterBook(earned){
  passport.earned=earned;
  $('[data-act="allFlags"]').setAttribute('aria-pressed',String(!earned));
  $('[data-act="earned"]').setAttribute('aria-pressed',String(earned));
  fillBook();
}
actions.earned=()=>filterBook(true);
actions.allFlags=()=>filterBook(false);
actions.clearFilter=()=>{passport.region=-1;$('#region').value='-1';passport.query='';$('#search').value='';filterBook(false);};
function viewFlag(code,list=[code]){
  viewer={code,list};
  const name=flagName(code),s=skill(code),[x,y]=PLACEMENT[code];
  openPanel(name,`
    <div class="detail-spread">
      <div class="flag-sample">${flag(code)}
        ${s.wins?`<span class="owned">${icon('star')} Collected</span>`:''}</div>
      <div class="pinpoint">
        <div class="locator">${art('atlas','Approximate location in '+REGIONS[regionOf(code)].name)}<i style="left:${x}%;top:${y}%"></i></div>
        <span>${REGIONS[regionOf(code)].name}</span>
      </div>
    </div>
    <div class="country-clue">
      ${round('readFlag','Hear this flag','sound')}
      <p>${esc(CLUES[code])}</p>
    </div>
    <div class="turn-page">${list.length>1?round('prevFlag','Previous flag','back'):''}
      <button class="big" data-act="tryFlag">${icon('play')} Try it</button>
      ${list.length>1?round('nextFlag','Next flag','right'):''}
    </div>`,'detail-panel');
  actions.readFlag();
}
actions.flag=btn=>{
  const code=btn.dataset.code;
  const list=page==='passport'?bookCodes():[...new Set($$('[data-act="flag"]',panel.open?panel:app).map(b=>b.dataset.code))];
  if($('#stamp-list'))passport.offset=$('#stamp-list').scrollTop;
  viewFlag(code,list);
};
actions.readFlag=()=>readAloud(flagName(viewer.code)+'. '+CLUES[viewer.code]);
function turnPage(by){
  const {code,list}=viewer;
  viewFlag(list[(list.indexOf(code)+by+list.length)%list.length],list);
}
actions.nextFlag=()=>turnPage(1);
actions.prevFlag=()=>turnPage(-1);
actions.tryFlag=()=>{
  if(page==='map'||page==='home'||page==='passport')gameFrom=page;
  startPractice('find',regionOf(viewer.code),viewer.code);
};
function profileChooser(){
  const cards=state.pilots.map((p,i)=>`<button class="profile ${state.active===i?'selected':''}" data-act="selectPilot" data-i="${i}">
      <span class="portrait" style="--face:${faceColors[p.face]}">${art(faces[p.face])}</span>
      <b>${esc(p.name)}</b>
      <small>${stamps(p)} stamps</small>
      ${state.active===i?icon('yes'):''}</button>`);
  if(state.pilots.length<6)cards.push(`<button class="profile add" data-act="newPilot">${icon('plus')}Add player</button>`);
  openPanel('Who’s flying?',`
    <div class="profiles">${cards.join('')}</div>
    <div class="row wrap"><button class="cream" data-act="editPilot">${icon('pen')} Edit ${esc(pilot().name)}</button></div>
    <p class="fine">Each player saves their own stamps and story on this device.</p>`,'profile-panel');
}
actions.pilots=profileChooser;
actions.selectPilot=el=>{
  state.active=+el.dataset.i;save();home();
};
function editPilot(isNew){
  const p=pilot();
  const face=isNew?(faces.findIndex((_,i)=>!state.pilots.some(p=>p.face===i))):p.face;
  openPanel(isNew?'New pilot':'Edit pilot',`
    <form id="pilot-form">
      <label for="pilot-name">Nickname</label>
      <input name="name" id="pilot-name" placeholder="Explorer" type="text" autocomplete="off" maxlength="16" spellcheck="false" enterkeyhint="done" value="${isNew?'':esc(p.name)}">
      <fieldset><legend>Pick your pilot</legend>
        <div class="faces">${faces.map((f,i)=>`<label class="face-pick"><input type="radio" name="face" value="${i}" aria-label="${faceNames[i]}" ${i===face?'checked':''}><span style="--face:${faceColors[i]}" class="portrait">${art(f)}</span></label>`).join('')}</div>
      </fieldset>
      <div class="row">
        <button type="button" class="cream" data-act="pilots">Cancel</button>
        <button class="big" type="submit">Save ${icon('yes')}</button>
      </div>
    </form>`,'profile-panel');
  $('#pilot-form').onsubmit=e=>{
    e.preventDefault();
    const values=new FormData(e.target);
    const name=String(values.get('name')).trim().slice(0,16)||'Explorer';
    const face=+values.get('face');
    if(isNew && state.pilots.length<6){
      state.pilots.push(makePilot(name,face));
      state.active=state.pilots.length-1;
    }else Object.assign(p,{name,face});
    save();tone('ok');home();
  };
}
actions.newPilot=()=>editPilot(true);
actions.editPilot=()=>editPilot(false);
function setting(key,text,info){
  return `<label class="switch">
    <span>${text}<small id="info-${key}">${info}</small></span>
    <input role="switch" type="checkbox" data-option="${key}" aria-label="${text}" aria-describedby="info-${key}" ${state[key]?'checked':''}>
  </label>`;
}
function settings(){
  const inGame=page==='game';
  openPanel(inGame?'Game paused':'Settings',`
    <div class="switches">
      ${setting('sound','Game sound','Play sound effects and allow speech.')}
      ${setting('voice','Read aloud','Use this device’s English voice, if available.')}
      ${setting('motion','Movement','Pip and the flags move when you play. Your device’s reduced motion setting comes first.')}
      ${setting('auto','Auto-advance','Move to the next puzzle after a correct answer.')}
    </div>
    ${inGame?caption('dismiss','Resume','play'):`
      <div class="row wrap">
        <button class="cream" data-act="pilots">Players</button>
        <button class="cream" data-act="grown">${icon('lock')} Grown-ups</button>
        <button class="cream" data-act="credits">${icon('info')} About</button>
      </div>`}
    ${!saving?'<p class="warning">Progress can’t be saved in this browser.</p>':''}`,'settings-panel');
  $$('[data-option]',panel).forEach(input=>input.onchange=()=>{
    const key=input.dataset.option;
    state[key]=input.checked;
    if(key==='motion'){
      if(state.motion)document.body.classList.add('started');
      syncMotion();
    }
    if(key==='sound'||key==='voice'){
      stopSpeech();
      if(state.sound)tone('ok');
      refreshSound();
    }
    save();
  });
}
actions.settings=settings;
actions.credits=()=>openPanel('About Flag Quest',`
  <div class="about">
    ${art('logo','Flag Quest')}
    <p>Follow the flags to deliver Pip’s letters. Each flight reveals part of a secret picture. Or pick a Mini Game to practice any time.</p>
    <p>Find 195 flags in the passport. Tap one to see a clue and its place on the map. The map is an illustration. The dots show approximate locations.</p>
    <p>Flag artwork from Flagpedia via FlagCDN. Coastlines and map points from Natural Earth. Type by the Fredoka and Nunito projects.</p>
    <p>Players and progress stay in this browser. No ads, accounts or purchases.</p>
    <button class="cream" data-act="settings">${icon('back')} Settings</button>
  </div>`);
actions.grown=()=>{
  const a=5+Math.floor(Math.random()*5),b=3+Math.floor(Math.random()*5);
  openPanel('Grown-ups',`<form class="gate">
    <p>To manage players and progress, solve this sum.</p>
    <label for="sum">${a} + ${b} =</label>
    <input id="sum" name="sum" type="text" inputmode="numeric" required maxlength="2" autocomplete="off">
    <p class="error" role="alert"></p>
    <div class="row"><button type="button" class="cream" data-act="settings">Cancel</button><button type="submit" class="big">Go ${icon('right')}</button></div>
  </form>`);
  $('.gate').onsubmit=e=>{
    e.preventDefault();if(+$('#sum').value===a+b)progressPanel();
    else{$('.error').textContent='Try the sum again.';$('#sum').select();}
  };
};
function progressPanel(){
  const p=pilot(), earned=collected(), review=flagCodes.filter(needsPractice);
  openPanel(p.name+'’s progress',`
    <div class="stats">
      <span><b>${p.chapter} / 6</b>Flights</span><span><b>${earned.length} / 195</b>Stamps</span>
      <span><b>${earned.filter(c=>skill(c).streak>=3).length}</b>Three in a row</span>
    </div>
    <p>${review.length?`Practice next: ${review.slice(0,8).map(flagName).join(', ')}${review.length>8?' and '+(review.length-8)+' more':''}.`:'Flags that need another try will appear here.'}</p>
    <p class="fine">A stamp marks a finished game round. Three in a row means three clean rounds for the same flag without a hint. Practice is open to all regions.</p>
    ${review.length?'<button class="cream" data-act="review">Practice missed flags</button>':''}
    <div class="row wrap management">
      <button class="cream" data-act="settings">Settings</button>
      <button class="cream warning" data-act="resetPilot">Start over</button>
      ${state.pilots.length>1?'<button class="cream warning" data-act="removePilot">Remove player</button>':''}
    </div>`,'progress-panel');
}
actions.review=()=>gameMenu(-2);
function confirmChange(remove){
  const name=esc(pilot().name);
  const result=remove?`This removes ${name} and all their stamps and story progress. The other ${state.pilots.length-1} player profiles will stay.`:`${name} will keep their nickname and picture, with no stamps or story progress. Other players will stay as they are.`;
  openPanel(remove?'Remove player?':'Start over?',`<p>${result} This can’t be undone.</p>
    <div class="row wrap management">
      <button class="cream" data-act="progress">Keep playing</button>
      <button class="cream warning" data-act="confirmChange" data-remove="${remove?1:0}">${remove?'Remove':'Start over'}</button>
    </div>`);
}
actions.progress=progressPanel;
actions.resetPilot=()=>confirmChange(false);
actions.removePilot=()=>confirmChange(true);
actions.confirmChange=el=>{
  if(+el.dataset.remove&&state.pilots.length>1){state.pilots.splice(state.active,1);state.active=0;}
  else state.pilots[state.active]=makePilot(pilot().name,pilot().face);
  save();home();
};
document.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||e.target.matches('input,select,textarea'))return;
  if(panel.open){
    if(panel.matches('.detail-panel')&&e.key==='ArrowRight')turnPage(1);
    if(panel.matches('.detail-panel')&&e.key==='ArrowLeft')turnPage(-1);
    return;
  }
  if(e.key==='Escape'){
    const leave={map:home,story:actions.leaveStory,game:actions.leaveGame,passport:actions.exitBook,arcade:actions.exitGames,results:actions.backPractice,reward:home,reveal:actions.map};
    leave[page]?.();
  }
  if(page==='game'&&/^[1-6]$/.test(e.key)){
    const choice=$$('.arena button:not(.envelope)')[+e.key-1];
    if(choice&&!choice.disabled){choice.focus();choice.click();}
  }
  if(e.key==='ArrowRight'&&page==='story')actions.nextStory();
  else if(e.key==='ArrowLeft'&&page==='story'&&storyState.seq!=='visits'&&storyState.i>0)actions.prevStory();
});
