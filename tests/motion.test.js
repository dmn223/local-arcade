import test from 'node:test';
import assert from 'node:assert/strict';
import {createMaze} from '../src/maze.js';
import {MAZE_PATTERNS,MAZE_CATEGORIES,normalizeMazeAppearance,patternPosition,rgbToHex,hexToRgb} from '../src/maze-styles.js';
import {readFileSync} from 'node:fs';
test('Maze reacts during a swipe, animates faster, sparkles and buffers the next move',async()=>{
  let saved=null,clickHandler,inputHandler;const frames=[],events={};
  const createNode=()=>({textContent:'',disabled:false,style:{values:{},setProperty(k,v){this.values[k]=v;}},classList:{values:new Set(),add(...v){v.forEach(x=>this.values.add(x))},remove(v){this.values.delete(v)}}});
  const player=createNode(),count=createNode(),percent=createNode(),fill=createNode(),moves=createNode(),undo=createNode();
  const cells=Array.from({length:25*31},createNode);
  const board={...createNode(),querySelectorAll(){return cells},addEventListener(n,f){events[n]=f},setAttribute(){},setPointerCapture(){}};
  const app={innerHTML:'',addEventListener(n,f){if(n==='click')clickHandler=f;if(n==='input')inputHandler=f;}};
  const picker={id:'maze-color',value:'#b9a2ff'},rgb=['185','162','255'].map((value,i)=>({id:'maze-rgb-'+i,dataset:{mazeRgb:String(i)},value})),hexLabel=createNode(),apply=createNode();
  globalThis.document={querySelector(q){return {'#app':app,'#maze-board':board,'#maze-player':player,'#maze-paint-count':count,'#maze-progress-percent':percent,'#maze-progress-fill':fill,'#maze-moves':moves,'#maze-color':picker,'#maze-rgb-0':rgb[0],'#maze-rgb-1':rgb[1],'#maze-rgb-2':rgb[2],'#maze-color-hex':hexLabel,'[data-action="maze-style-color"]':apply,'[data-action="maze-undo"]':undo}[q]||null;}};
  Object.defineProperty(globalThis,'navigator',{value:{onLine:true},configurable:true});
  globalThis.window={addEventListener(){},scrollTo(){},matchMedia(){return {matches:false}}};
  globalThis.localStorage={getItem(){return saved},setItem(k,v){saved=v}};
  globalThis.requestAnimationFrame=fn=>frames.push(fn);
  const click=(action,params={})=>clickHandler({target:{closest(){return {disabled:false,dataset:{action,...params}}}}});
  const event=(x,y)=>({button:0,pointerId:1,isPrimary:true,clientX:x,clientY:y});
  await import('../src/app.js');click('open-maze');assert.match(app.className,/maze-app/);
  events.pointerdown(event(100,100));events.pointermove(event(95,100));assert.equal(frames.length,0,'ignore accidental short movement');
  events.pointermove(event(88,100));assert.equal(moves.textContent,1,'move begins during swipe');assert.equal(frames.length,1);
  events.pointermove(event(70,100));events.pointerup(event(60,100));assert.equal(frames.length,1,'one move per swipe');
  frames.shift()(0);frames.shift()(50);
  const paintedMid=cells.filter(c=>c.classList.values.has('painted')).length;
  assert.ok(paintedMid>0&&paintedMid<5,'paint appears along the path before the end');assert.ok(player.style.values['--tx']);
  assert.equal(cells.filter(c=>c.classList.values.has('fresh')).length,paintedMid,'newly painted cells sparkle');
  await new Promise(resolve=>setTimeout(resolve,65));assert.equal(JSON.parse(saved).maze.moves,1,'progress persists asynchronously');
  events.pointerdown(event(100,100));events.pointermove(event(112,100));events.pointerup(event(160,100));
  assert.equal(moves.textContent,1,'next move waits for current animation');
  frames.shift()(165);
  const painted=cells.filter(c=>c.classList.values.has('painted'));assert.equal(painted.length,5,'short slide completed before 170 ms');
  assert.equal(new Set(painted.map(c=>c.style.values['--paint'])).size,5);assert.equal(count.textContent,'6 / 460 celule');
  assert.equal(moves.textContent,2,'queued swipe begins without an extra frame');
  // The completed slide's coordinates must match the real CSS grid cell centre
  // at phone, desktop and zoomed sizes, including the spaces between cells.
  const layout=createMaze(1),pos=JSON.parse(saved).maze.position;
  for(const [width,gap] of [[343,.65],[359,.65],[520.55,.65],[460,1]]){
    const height=width*layout.rows/layout.cols;
    for(const [axis,length,n,index] of [['x',width,layout.cols,pos%layout.cols],['y',height,layout.rows,Math.floor(pos/layout.cols)]]){
      const offset=parseFloat(player.style.values['--t'+axis])/100*length+Number(player.style.values['--g'+axis])*gap;
      const cell=(length-(n-1)*gap)/n;
      assert.ok(Math.abs(offset-(index*(cell+gap)+cell/2))<1e-8,'ball stays centred in the actual grid cell');
    }
  }
  events.animationend({animationName:'maze-sparkle',target:painted[0]});assert.equal(painted[0].classList.values.has('fresh'),false,'sparkle is cleaned up');
  click('maze-zoom');assert.match(app.innerHTML,/--zoom:1.45/);assert.match(app.innerHTML,/aria-pressed="true"/);assert.equal(JSON.parse(saved).maze.moves,2,'zoom flushes local progress');
  click('maze-zoom');assert.match(app.innerHTML,/--zoom:1;/);assert.equal(JSON.parse(saved).maze.moves,2);
  const progressBeforeAppearance=JSON.parse(saved).maze;
  click('maze-style-open');assert.match(app.innerHTML,/Aspectul traseului/);assert.match(app.innerHTML,/maze-rgb-0/);
  rgb[0].value='23';rgb[1].value='48';rgb[2].value='173';inputHandler({target:rgb[0]});
  assert.equal(picker.value,'#1730ad');assert.equal(hexLabel.textContent,'#1730AD');
  rgb[2].value='256';inputHandler({target:rgb[2]});assert.equal(apply.disabled,true);
  rgb[2].value='173';inputHandler({target:rgb[2]});assert.equal(apply.disabled,false);
  click('maze-style-color');assert.equal(JSON.parse(saved).mazeAppearance.color,'#1730ad');assert.match(app.innerHTML,/data-paint-mode="solid"/);
  click('maze-style-open');click('maze-style-category',{category:'animals'});assert.match(app.innerHTML,/Capibara/);assert.doesNotMatch(app.innerHTML,/data-pattern="donut"/);
  click('maze-style-pattern',{pattern:'capybara'});assert.equal(JSON.parse(saved).mazeAppearance.pattern,'capybara');assert.match(app.innerHTML,/data-paint-mode="pattern"/);
  assert.deepEqual(JSON.parse(saved).maze,progressBeforeAppearance,'changing appearance cannot change progress');
  click('home');click('open-maze');assert.match(app.innerHTML,/data-paint-mode="pattern"/);
  click('maze-style-open');click('maze-style-category',{category:'colors'});click('maze-style-rainbow');assert.match(app.innerHTML,/data-paint-mode="rainbow"/);

});

test('Pattern gallery is complete, unique, bundled with the offline PWA and safe to restore',()=>{
  assert.equal(MAZE_PATTERNS.length,65);
  assert.equal(new Set(MAZE_PATTERNS.map(x=>x.id)).size,65);
  for(const [category] of MAZE_CATEGORIES.slice(1))assert.ok(MAZE_PATTERNS.filter(x=>x.category===category).length>=15);
  for(const pattern of MAZE_PATTERNS){
    const [x,y]=patternPosition(pattern.id).split(' ').map(parseFloat);
    assert.ok(x>=0&&x<=100&&y>=0&&y<=100);
  }
  assert.deepEqual(normalizeMazeAppearance({mode:'unknown',color:'invalid',pattern:'unknown'}),normalizeMazeAppearance());
  assert.equal(rgbToHex([0,255,1]),'#00ff01');assert.deepEqual(hexToRgb('#00ff01'),[0,255,1]);assert.equal(rgbToHex([0,256,1]),null);
  const png=readFileSync(new URL('../assets/maze-patterns.png',import.meta.url));
  assert.equal(png.readUInt32BE(16),512);assert.equal(png.readUInt32BE(20),576);
  const cache=readFileSync(new URL('../sw.js',import.meta.url),'utf8');assert.match(cache,/maze-patterns\.png/);assert.match(cache,/maze-styles\.js/);
});
