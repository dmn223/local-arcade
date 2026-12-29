import test from 'node:test';
import assert from 'node:assert/strict';
import {createMaze,inspectMaze,newMazeGame,mazeMove,slide,undoMaze} from '../src/maze.js';
import {CONFIGS,SIZE,autoPlace,pieceCells,canPlace,place,dragAnchor,shoot,destroyedPieces,newBattle,prepareDuel} from '../src/fleet.js';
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
 const b=createMaze(1),g=newMazeGame(1),d=[0,1,2,3].find(d=>slide(b,g.position,d).path.length);
 const s=slide(b,g.position,d),result=mazeMove(g,b,d);
 assert.equal(result.position,s.end);assert.ok(s.path.every(i=>result.painted.includes(i)));
 assert.equal(result.moves,1);assert.equal(slide(b,s.end,d).path.length,0);assert.deepEqual(undoMaze(result),g);
});
test('mixed fleet has 2 planes and 3 boats, all legal on a 12x12 grid',()=>{
 assert.equal(SIZE,12);assert.deepEqual(CONFIGS.mixed.pieces.map(p=>p.type),['plane','plane','ship','ship','ship']);
 for(let i=0;i<100;i++){
  const fleet=autoPlace('mixed');assert.equal(fleet.length,5);
  assert.deepEqual(fleet.map(p=>p.cells.length),[10,10,4,3,2]);
  const cells=fleet.flatMap(p=>p.cells);assert.equal(new Set(cells).size,cells.length);assert.ok(cells.every(i=>i>=0&&i<SIZE*SIZE));
 }
});
test('a placed piece can be moved and rotated without overwriting another piece',()=>{
 let list=place('mixed',[],4*SIZE+4,0,0);assert.ok(list);
 list=place('mixed',list,0,0,2);assert.ok(list);
 const old=list.find(p=>p.pieceIndex===0);const grabbed=old.cells[1];
 const target=grabbed+SIZE;const anchor=dragAnchor(old.anchor,grabbed,target);
 assert.equal(anchor,old.anchor+SIZE);
 let result=place('mixed',list,anchor,old.rotation,0);assert.ok(result);assert.equal(result.length,2);
 assert.equal(result.find(p=>p.pieceIndex===0).anchor,anchor);
 assert.equal(result.find(p=>p.pieceIndex===2),list[1]);
 assert.ok(result.find(p=>p.pieceIndex===0).cells.includes(target));
 assert.equal(place('mixed',result,0,0,0),null,'edge collision');
 assert.equal(place('mixed',result,anchor,0,2),null,'overlap');
 assert.ok(place('mixed',result,anchor,1,0),'rotate existing aircraft');
 assert.equal(dragAnchor(0,1,0),null,'no column wrapping');
 assert.equal(pieceCells('mixed',2,5,2),null,'boat rotation limited');
});
test('plane cockpit destroys plane, boat requires all hits, victory requires every piece',()=>{
 const fleet=autoPlace('mixed');let shots={};
 const first=fleet[0];let result=shoot('mixed',fleet,shots,first.cells[1]);shots=result.shots;
 assert.equal(result.status,'hit');assert.equal(result.sunk.length,0);assert.equal(result.won,false);
 result=shoot('mixed',fleet,shots,first.anchor);shots=result.shots;assert.equal(result.status,'head');assert.deepEqual(result.sunk,[0]);
 assert.equal(shoot('mixed',fleet,shots,first.anchor),null);assert.equal(shoot('mixed',fleet,shots,first.cells[2]),null);
 result=shoot('mixed',fleet,shots,fleet[1].anchor);shots=result.shots;assert.equal(result.sunk.length,2);assert.equal(result.won,false);
 for(const boat of fleet.slice(2))for(let i=0;i<boat.cells.length;i++){
  result=shoot('mixed',fleet,shots,boat.cells[i]);shots=result.shots;
  assert.equal(result.sunk.includes(boat.pieceIndex),i===boat.cells.length-1);
  if(boat.pieceIndex!==4||i!==boat.cells.length-1)assert.equal(result.won,false);
 }
 assert.equal(result.won,true);assert.equal(destroyedPieces('mixed',fleet,shots).length,5);
 assert.equal(shoot('mixed',fleet,shots,-1),null);
});

test('duel migration preserves saved fleets and shots from the former pass-and-play mode',()=>{
 let b=newBattle();b.placements=[autoPlace('mixed'),autoPlace('mixed')];const fleets=structuredClone(b.placements);
 b.phase='play';b.turn=0;b.shots[0]={5:'miss'};b.pending={message:'Ratare!',status:'miss'};delete b.lastShots;
 prepareDuel(b);assert.equal(b.turn,1);assert.equal(b.pending,null);assert.deepEqual(b.shots[0],{5:'miss'});assert.deepEqual(b.placements,fleets);assert.equal(b.lastShots[0].status,'miss');
 prepareDuel(b);assert.equal(b.turn,1,'migration is idempotent');
 b.phase='handoff';b.nextPhase='play';b.nextPlayer=0;b.pending={message:'Lovitura!',status:'hit'};
 prepareDuel(b);assert.equal(b.phase,'play');assert.equal(b.turn,0);assert.equal(b.lastShots[1].status,'hit');assert.equal(b.nextPhase,null);
 b.phase='handoff';b.nextPhase='setup';b.nextPlayer=1;prepareDuel(b);assert.equal(b.phase,'handoff','secret setup must remain private');
});
