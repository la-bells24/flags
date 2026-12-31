// Run with the same Playwright installation as play.cjs.
const assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const {resolve} = require('node:path');
const {chromium} = require('playwright');
const url = process.env.FLAG_URL || pathToFileURL(resolve(__dirname,'../index.html')).href;

async function testLayout(page){
  let release;
  const delayed=new Promise(r=>{release=r;});
  await page.route('**/assets/art/*.webp',async route=>{await delayed;await route.continue();});
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.evaluate(()=>document.fonts.ready);
  const artSizes=()=>page.locator('.brand img,.hero img').evaluateAll(images=>images.map(img=>[img.offsetWidth,img.offsetHeight]));
  const before=await artSizes();
  assert.equal(await page.locator('.hero img').evaluate(img=>img.complete),false);
  assert.ok(before.every(([w,h])=>w>0&&h>0));
  release();
  await page.waitForLoadState('load');
  assert.deepEqual(await artSizes(),before);
  await page.unroute('**/assets/art/*.webp');
  assert.match(await page.innerText('.intro-line'),/Match flags.*mail/);
  assert.equal(await page.evaluate(()=>state.auto),false);
  assert.equal(await page.evaluate(()=>document.getAnimations().some(a=>a.effect.getTiming().iterations===Infinity)),false);
  await page.evaluate(()=>{state.sound=false;});
  for(const [width,height] of [[390,844],[768,1024],[480,320],[1280,800],[320,480],[320,400]]){
    await page.setViewportSize({width,height});
    await page.evaluate(()=>home());
    const flags=await page.locator('.pennant:visible').evaluateAll(buttons=>buttons.map(b=>b.getBoundingClientRect().toJSON()));
    assert.ok(flags.length>=7);
    for(const [i,r] of flags.entries()){
      assert.ok(r.width>=44&&r.height>=44,'Small flag at '+width);
      if(i)assert.ok(r.left>=flags[i-1].right-1,'Overlapping flags at '+width);
    }
    assert.ok(await page.evaluate(()=>{
      const goal=document.querySelector('.intro-line').getBoundingClientRect();
      const plane=document.querySelector('.hero').getBoundingClientRect();
      return goal.bottom<=plane.top||goal.right<=plane.left;
    }),'Goal covers Pip at '+width);
    await page.evaluate(()=>{
      startPractice('find');
      beginRound('find','mh',['mh','vc','cd'],true);
      document.querySelector('[data-code=cd]').click();
    });
    assert.ok(await page.evaluate(()=>{
      const guide=document.querySelector('.guide').getBoundingClientRect();
      return [...document.querySelectorAll('.choice')].every(el=>el.getBoundingClientRect().bottom<guide.top);
    }),'Hint covers puzzle at '+width);
    await page.evaluate(()=>{practice.answers=['vc','kn','ag','tt','do'];showResults();});
    assert.equal(await page.locator('.score-stamp').count(),5);
    assert.ok((await page.locator('h1').boundingBox()).y>=0);
    if(width===320){
      await page.mouse.wheel(0,600);
      await page.waitForFunction(()=>scrollY>0);
    }
    await page.locator('[data-act=again]').scrollIntoViewIfNeeded();
    const again=await page.locator('[data-act=again]').boundingBox();
    assert.ok(again.y>=0&&again.y+again.height<=height+1,'Play again clipped at '+height);
  }
  await page.evaluate(()=>story());
  assert.equal(await page.evaluate(()=>scrollY),0);
  console.log('Image space, touch targets, hints, scrolling and Results passed.');
}

async function testKeyboard(page){
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(()=>showMap());
  await page.getByRole('button',{name:/Asia 0 \/ 6 letters/}).waitFor();
  await page.getByRole('button',{name:/0 \/ 6 mystery picture pieces/}).waitFor();
  await page.keyboard.press('Tab');
  await page.focus('[data-act=sound]');
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.act),'sound');
  await page.keyboard.press('Enter');
  for(const [code,positions] of [['pk',['left','middle','right']],['jp',['top','middle','bottom']]]){
    await page.evaluate(code=>startPractice('tiles',-1,code),code);
    for(const position of positions){
      await page.focus('.hint');
      await page.keyboard.press('Enter');
      const target=page.locator('.tile.suggest');
      const number=await target.innerText();
      const words='Put piece '+number+' in the '+position+' space.';
      assert.equal(await page.innerText('.words'),words);
      assert.equal(await page.innerText('#guide-update'),words);
      await page.getByRole('button',{name:words+' Repeat the instructions'}).waitFor();
      await page.keyboard.press(number);
      assert.equal(await page.evaluate(()=>document.activeElement.matches('.tile:not(:disabled),.proceed')),true);
    }
    assert.equal(await page.evaluate(()=>document.activeElement.dataset.act),'advance');
    assert.match(await page.getAttribute('.meter','aria-label'),/1 of 1 completed/);
  }
  await page.evaluate(()=>startPractice('pairs'));
  await page.locator('.hint').click();
  const pair=await page.locator('.pair.suggest .piece-number').allTextContents();
  assert.equal(await page.innerText('.words'),'Cards '+pair.join(' and ')+' match.');
  for(const number of pair)await page.keyboard.press(number);
  assert.equal(await page.locator('.pair.won').count(),2);
  assert.ok(await page.evaluate(()=>document.activeElement.matches('.pair:not(:disabled)')));
  console.log('Accessible names, numbered hints and keyboard focus passed.');
}

async function testPause(page){
  await page.clock.install();
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.evaluate(()=>{state.auto=true;startPractice('find');});
  const solve=()=>page.evaluate(()=>document.querySelector('.choice[data-code='+activity.code+']').click());
  await solve();
  await page.getByRole('button',{name:'Pause game'}).click();
  assert.equal(await page.innerText('#panel-title'),'Game paused');
  assert.equal(await page.locator('.guide-face').evaluate(el=>getComputedStyle(el).animationPlayState),'paused');
  await page.clock.fastForward(3000);
  await page.getByRole('button',{name:'Resume'}).click();
  await page.waitForFunction(()=>!document.body.classList.contains('paused'));
  await page.clock.fastForward(3000);
  assert.equal(await page.evaluate(()=>practice.index),0);
  await page.locator('.proceed').click();
  await solve();
  // Exercise visibilitychange deterministically even when a test browser emulates focus.
  const setHidden=hidden=>page.evaluate(hidden=>{
    if(hidden)Object.defineProperty(document,'hidden',{value:true,configurable:true});
    else delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  },hidden);
  await setHidden(true);
  await page.clock.fastForward(3000);
  await setHidden(false);
  await page.clock.fastForward(3000);
  assert.equal(await page.evaluate(()=>practice.index),1);
  await page.locator('.proceed').click();
  await solve();
  await page.clock.fastForward(3000);
  assert.equal(await page.evaluate(()=>practice.index),3);
  await page.evaluate(()=>{
    startPractice('pairs');
    const cards=[...document.querySelectorAll('.pair')];
    cards[0].click();
    cards.find(b=>b.dataset.code!==cards[0].dataset.code).click();
  });
  await setHidden(true);
  await page.clock.fastForward(3000);
  assert.equal(await page.locator('.pair.up').count(),2);
  await setHidden(false);
  await page.clock.fastForward(1300);
  assert.equal(await page.locator('.pair.up').count(),0);
  await page.evaluate(()=>startPractice('sky'));
  await page.getByRole('button',{name:'Pause game'}).click();
  await page.getByRole('switch',{name:'Movement'}).uncheck();
  await page.getByRole('button',{name:'Resume'}).click();
  assert.equal(await page.locator('.aerostat').first().evaluate(el=>el.getAnimations().length),0);
  await page.reload();
  assert.deepEqual(await page.evaluate(()=>[state.motion,state.auto]),[false,true]);
  await page.getByRole('button',{name:'Settings'}).click();
  await page.getByRole('switch',{name:'Movement'}).check();
  await page.keyboard.press('Escape');
  await page.evaluate(()=>startPractice('sky'));
  await page.waitForFunction(()=>document.querySelector('.aerostat').getAnimations().some(a=>a.playState==='running'));
  await page.emulateMedia({reducedMotion:'reduce'});
  assert.equal(await page.locator('.aerostat').first().evaluate(el=>el.getAnimations().length),0);
  console.log('Pause, hidden tabs, saved preferences and reduced motion passed.');
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try{
    const page=await browser.newPage({viewport:{width:390,height:844}});
    page.setDefaultTimeout(5000);
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await testLayout(page);
    await page.emulateMedia({reducedMotion:'reduce'});
    await testKeyboard(page);
    await testPause(page);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
