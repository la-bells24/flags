// Use an installed Playwright and a fresh disposable browser profile.
const assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const {resolve} = require('node:path');
const {chromium} = require('playwright');
const url = process.env.FLAG_URL || pathToFileURL(resolve(__dirname,'../index.html')).href;
const width=Number(process.env.WIDTH)||1280, height=Number(process.env.HEIGHT)||800;
const touch=!!process.env.TOUCH;
const fail=[];
let page;
const read=s=>page.evaluate(s);
const act=(name,extra='')=>tap('[data-act="'+name+'"]'+extra);
const usable=s=>page.locator(s).first().waitFor({state:'visible', timeout:5000});
async function tap(s){
  const el=page.locator(s).first();
  await el.scrollIntoViewIfNeeded({timeout:3600});
  await (touch?el.tap({timeout:4000}):el.click({timeout:4000}));
}
async function testProfiles(){
  await act('pilots');
  await act('newPilot');
  await page.fill('#pilot-name','Luna <3');
  await tap('input[name=face][value="1"]');
  await tap('form button[type=submit]');
  assert.equal(await read('pilot().name'),'Luna <3');
  assert.equal(await read('pilot().face'),1);
  assert.equal(await read('state.pilots.length'),2);
  await act('pilots');await act('editPilot');await page.fill('#pilot-name','Milo');
  await tap('form button[type=submit]');
  await page.reload();assert.equal(await read('pilot().name'),'Milo');
  await act('sound');assert.equal(await read('state.sound'),false);
  await act('settings');
  assert.equal(await page.isChecked('input[data-option=auto]'),false);
  await act('dismiss');
}
async function answer(a){
  const code=a.code;
  const pick=c=>act('choice','[data-code="'+c+'"]');
  switch(a.kind){
    case 'pairs':
      for(const c of a.options){
        for(const n of [0,1]){
          await tap('.pair[data-code="'+c+'"]:not(.up)');
        }
      }
      break;
    case 'sky':
      for(const c of a.sequence)await pick(c);
      break;
    case 'tiles':
      for(const i of [0,1,2])await act('tile','[data-index="'+i+'"]');
      break;
    case 'paint':
      await act('paint','[data-paint="'+await read('PARTS[activity.code][2]')+'"]');break;
    default:await pick(code);
  }
  assert.equal(await read('activity.done'),true,'Unsolved '+a.kind+' for '+code);
  await usable('.proceed');
}
async function testStory(){
  await act('play');await usable('.story');
  for(let i=0;i<3;i++)await act('nextStory');
  await usable('.map');
  await act('stop','[data-i="1"]');await usable('dialog .stop-menu');await act('dismiss');
  const played=new Set();
  for(let ch=0;ch<6;ch++){
    assert.equal(await read('pilot().chapter'),ch);
    await act('takeoff');
    for(let step=0;step<12;step++){
      await usable('.arena');
      const a=await read('activity');
      assert.equal(a.step,step);
      played.add(a.kind);
      if(step===0&&ch===0){
        const wrong=a.options.filter(c=>c!==a.code);
        for(const c of wrong)await act('choice','[data-code="'+c+'"]');
        assert.equal(await read('pilot().step'),0);
        assert.equal(await read('document.querySelector(".suggest").dataset.code'),a.code);
      }
      if(ch===0&&step===1){
        await act('leaveGame');await act('home');await page.reload();
        assert.equal(await read('pilot().step'),1);
        await act('play');await act('takeoff');
      }
      if(ch===0&&step===1&&!touch){
        const src=page.locator('.envelope'),dst=page.locator('.postbox[data-code="'+a.code+'"]');
        await src.dragTo(dst,{timeout:3500});
        assert.equal(await read('activity.done'),true,'Drag failed');
      }else await answer(a);
      await act('advance');
    }
    await usable('.story');
    assert.equal(await read('storyState.i'),ch);
    await act('nextStory');await usable('.reveal');
    assert.equal(await page.locator('.piece.found').count(),ch+1);
    if(ch<5)await act('map');
    console.log('Flight',ch+1,'complete.');
  }
  await act('give');await act('nextStory');await act('nextStory');await usable('.reward');
  assert.equal(await read('pilot().end'),true);
  assert.equal(await read('stamps(pilot())'),36);
  await act('letter');
  await usable('.mail-panel[open] .airmail');
  assert.equal(await page.locator('.airmail h3 bdi').textContent(),'Milo');
  assert.equal(await page.locator('.souvenir-row').count(),6);
  assert.equal(await page.locator('.souvenir-row img').count(),36);
  await page.evaluate(()=>Promise.all(Array.from(document.querySelectorAll('.airmail img'),im=>im.decode())));
  await act('dismiss');
  await act('passport');await act('letter');
  await usable('.mail-panel[open] .airmail');
  await act('dismiss');await act('exitBook');
  await act('home');
  await act('pilots');await act('selectPilot','[data-i="0"]');
  assert.equal(await read('stamps(pilot())'),0);
  assert.equal(await read('pilot().hasRead'),false);
  await act('passport');assert.equal(await page.locator('#app [data-act="letter"]').count(),0);
  await act('exitBook');
  console.log('Story and profile isolation passed.',[...played].join(', '));
}
async function testBook(){
  await act('passport');assert.equal(await page.locator('.collectible').count(),195);
  await page.fill('#search','pak');await tap('.collectible[data-code=pk]');
  await usable('dialog.detail-panel');
  await tap('dialog [data-act=tryFlag]');await answer(await read('activity'));await act('advance');await usable('.results');
  await act('home');await act('passport');await act('earned');
  assert.equal(await page.locator('.collectible').count(),1);
  await act('allFlags');await page.selectOption('#region','5');
  assert.equal(await page.locator('.collectible').count(),14);
  await tap('.collectible');await act('nextFlag');const next=await read('viewer.code');
  await act('prevFlag');assert.notEqual(next,await read('viewer.code'));
  await act('dismiss');await act('exitBook');
}
async function testGames(){
  await act('games');
  for(const game of await read('Object.keys(GAMES)')){
    await page.selectOption('#region','2');
    await act('startGame','[data-kind="'+game+'"]');
    const rounds=await read('practice.rounds.length');
    for(let j=0;j<rounds;j++){
      const a=await read('activity');assert.equal(a.region,2);
      await act('hint');await answer(a);await act('advance');
    }
    await usable('.results');await act('backPractice');
    console.log(game,'passed.');
  }
  await act('exitGames');await usable('.home');
}
async function testProfileManagement(){
  await act('settings');await act('grown');
  const sum=(await page.textContent('label[for=sum]')).match(/\d+/g).map(Number).reduce((a,b)=>a+b);
  await page.fill('#sum',String(sum));await tap('form button[type=submit]');
  await usable('.stats');await act('resetPilot');await act('progress');
  assert.ok(await read('stamps(pilot())>0'));
  await act('resetPilot');await act('confirmChange');
  assert.equal(await read('stamps(pilot())'),0);
  await act('pilots');await act('selectPilot','[data-i="1"]');
  assert.equal(await read('stamps(pilot())'),36);
  console.log('Passport, saved progress, grown-up gate and reset isolation passed.');
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try{
    page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'});
    page.on('pageerror',e=>{console.error(e.message);fail.push(e.message);});
    page.on('response',r=>{if(r.status()>=400)fail.push(r.status()+' '+r.url());});
    page.on('requestfailed',r=>{if(!r.failure().errorText.includes('ABORTED'))fail.push(r.url());});
    await page.goto(url,{waitUntil:'load'});await usable('.home');
    await testProfiles();await testStory();await testBook();await testGames();await testProfileManagement();
    assert.deepEqual(fail,[]);
    console.log('PASS',width,height,touch?'touch':'mouse');
  }catch(error){
    if(page)console.error(await page.evaluate('document.body.innerText.slice(0,300)').catch(()=>null));
    throw error;
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
