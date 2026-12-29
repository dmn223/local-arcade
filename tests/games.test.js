import test from 'node:test';
import assert from 'node:assert/strict';
import {createMaze,inspectMaze,newMazeGame,mazeMove,slide,undoMaze} from '../src/maze.js';
import {CONFIGS,autoPlace,pieceCells,canPlace,shoot,destroyedPieces} from '../src/fleet.js';
test('large maze levels are deterministic, paintable and cannot trap the player',()=>{
 for(let level=1;level<=32;level++){
  const m=createMaze(level),stats=inspectMaze(m);
  assert.ok(m.cols>=25 && m.rows>=31);
  assert.ok(m.total>=400 && m.stopCount>=145);
  assert.equal(stats.covered.size,m.total);
  assert.equal(m.walls.filter(w=>!w).length,m.total);
  assert.equal(stats.reversible,true);
  assert.deepEqual(createMaze(level).walls,m.walls);
 }
});
test('slide is forced to the wall, paint and undo work',()=>{
 const b=createMaze(1),g=newMazeGame(1);
 const d=[0,1,2,3].find(d=>slide(b,g.position,d).path.length);
 const s=slide(b,g.position,d),result=mazeMove(g,b,d);
 assert.equal(result.position,s.end);
 assert.ok(s.path.every(i=>result.painted.includes(i)));
 assert.equal(result.moves,1);
 assert.equal(slide(b,s.end,d).path.length,0);
 assert.deepEqual(undoMaze(result),g);
});
for(const mode of ['planes','ships'])test(mode+' placements never overlap and shots resolve',()=>{
 for(let i=0;i<50;i++){
  const fleet=autoPlace(mode);
  assert.equal(fleet.length,CONFIGS[mode].pieces.length);
  const cells=fleet.flatMap(p=>p.cells);
  assert.equal(new Set(cells).size,cells.length);
  assert.ok(cells.every(i=>i>=0 && i<100));
  let shots={};
  if(mode==='planes'){
   for(const p of fleet){const result=shoot(mode,fleet,shots,p.anchor);shots=result.shots;assert.equal(result.status,'head');}
  }else{
   for(const i of cells){const result=shoot(mode,fleet,shots,i);shots=result.shots;assert.equal(result.status,'hit');}
  }
  assert.equal(destroyedPieces(mode,fleet,shots).length,fleet.length);
  assert.equal(shoot(mode,fleet,shots,mode==='planes'?fleet[0].anchor:cells[0]),null);
 }
});
test('plane head and rotations are valid',()=>{
 assert.equal(pieceCells('planes',0,44,0).length,10);
 assert.equal(pieceCells('planes',0,44,1).length,10);
 assert.equal(pieceCells('planes',0,44,2).length,10);
 assert.equal(pieceCells('planes',0,44,3).length,10);
 assert.equal(pieceCells('planes',0,0,0),null);
 assert.equal(canPlace('planes',[{cells:pieceCells('planes',0,44,0)}],44,0),null);
});
