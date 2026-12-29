import test from 'node:test';
import assert from 'node:assert/strict';
import {createMaze} from '../src/maze.js';
test('Maze reacts during a swipe, animates faster, sparkles and buffers the next move',async()=>{
  let saved=null,clickHandler;const frames=[],events={};
  const createNode=()=>({textContent:'',disabled:false,style:{values:{},setProperty(k,v){this.values[k]=v;}},classList:{values:new Set(),add(...v){v.forEach(x=>this.values.add(x))},remove(v){this.values.delete(v)}}});
  const player=createNode(),count=createNode(),percent=createNode(),fill=createNode(),moves=createNode(),undo=createNode();
  const cells=Array.from({length:25*31},createNode);
  const board={...createNode(),querySelectorAll(){return cells},addEventListener(n,f){events[n]=f},setAttribute(){},setPointerCapture(){}};
  const app={innerHTML:'',addEventListener(n,f){if(n==='click')clickHandler=f;}};
  globalThis.document={querySelector(q){return {'#app':app,'#maze-board':board,'#maze-player':player,'#maze-paint-count':count,'#maze-progress-percent':percent,'#maze-progress-fill':fill,'#maze-moves':moves,'[data-action="maze-undo"]':undo}[q]||null;}};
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
});
