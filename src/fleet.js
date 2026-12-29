export const SIZE=12;
export const CONFIGS={mixed:{label:'Avioane & Vapoare',pieces:[
  {name:'Avion 1',type:'plane',rotations:4},
  {name:'Avion 2',type:'plane',rotations:4},
  {name:'Barca 1',type:'ship',length:4,rotations:2},
  {name:'Barca 2',type:'ship',length:3,rotations:2},
  {name:'Barca 3',type:'ship',length:2,rotations:2}
]}};
const PLANE=[[0,0],[1,-2],[1,-1],[1,0],[1,1],[1,2],[2,0],[3,-1],[3,0],[3,1]];
const validCell=i=>Number.isInteger(i)&&i>=0&&i<SIZE*SIZE;
export function pieceCells(mode,pieceIndex,anchor,rotation) {
  const piece=CONFIGS[mode]?.pieces[pieceIndex];
  if(!piece||!validCell(anchor)||!Number.isInteger(rotation)||rotation<0||rotation>=piece.rotations)return null;
  const r=Math.floor(anchor/SIZE),c=anchor%SIZE;
  const offsets=piece.type==='plane'?PLANE:Array.from({length:piece.length},(_,i)=>[0,i]);
  const result=[];
  for(const [x,y] of offsets) {
    let rr=x,cc=y;
    for(let d=0;d<rotation;d++) [rr,cc]=[cc,-rr];
    rr+=r;cc+=c;
    if(rr<0||rr>=SIZE||cc<0||cc>=SIZE)return null;
    result.push(rr*SIZE+cc);
  }
  return result;
}
export function canPlace(mode,placements,anchor,rotation,pieceIndex) {
  const cells=pieceCells(mode,pieceIndex,anchor,rotation);
  if(!cells)return null;
  const occupied=new Set(placements.filter(p=>p.pieceIndex!==pieceIndex).flatMap(p=>p.cells));
  return cells.every(c=>!occupied.has(c))?cells:null;
}
export function place(mode,placements,anchor,rotation,pieceIndex) {
  const cells=canPlace(mode,placements,anchor,rotation,pieceIndex);
  if(!cells)return null;
  return [...placements.filter(p=>p.pieceIndex!==pieceIndex),{pieceIndex,anchor,rotation,cells}].sort((a,b)=>a.pieceIndex-b.pieceIndex);
}
// Preserve the cell the player grabbed, rather than snapping the nose of a plane to their finger.
export function dragAnchor(anchor,grabbed,target) {
  if(![anchor,grabbed,target].every(validCell))return null;
  const r=Math.floor(anchor/SIZE)+Math.floor(target/SIZE)-Math.floor(grabbed/SIZE);
  const c=anchor%SIZE+target%SIZE-grabbed%SIZE;
  return r>=0&&r<SIZE&&c>=0&&c<SIZE?r*SIZE+c:null;
}
export function autoPlace(mode,rng=Math.random) {
  const cfg=CONFIGS[mode];
  for(let tries=0;tries<300;tries++){
    let list=[];
    for(let n=0;n<cfg.pieces.length;n++){
      const options=[];
      for(let anchor=0;anchor<SIZE*SIZE;anchor++)for(let rot=0;rot<cfg.pieces[n].rotations;rot++){
        const cells=canPlace(mode,list,anchor,rot,n);
        if(cells)options.push({pieceIndex:n,anchor,rotation:rot,cells});
      }
      if(!options.length)break;
      list.push(options[Math.floor(rng()*options.length)]);
    }
    if(list.length===cfg.pieces.length)return list;
  }
  throw new Error('Nu am putut amplasa piesele.');
}
export function newBattle(mode='mixed',players=['Patri','Tu']) {
  return {mode,players,phase:'setup',setupPlayer:0,turn:0,placements:[[],[]],shots:[{},{}],rotation:0,selectedPiece:0,lastShots:[null,null],pending:null,winner:null,nextPhase:null,nextPlayer:null};
}
// Keep games saved before the shared-screen update. A previous shot still counts.
export function prepareDuel(b) {
  if(!Array.isArray(b.lastShots))b.lastShots=[null,null];
  if(b.phase==='handoff'&&b.nextPhase==='play'){
    if(b.pending)b.lastShots[b.turn]=b.pending;
    b.turn=b.nextPlayer;b.phase='play';b.pending=null;b.nextPlayer=null;b.nextPhase=null;
  }else if(b.phase==='play'&&b.pending){
    b.lastShots[b.turn]=b.pending;b.turn=1-b.turn;b.pending=null;
  }
  return b;
}
function isDestroyed(mode,p,shots) {
  return CONFIGS[mode].pieces[p.pieceIndex].type==='plane'?shots[p.anchor]==='head':p.cells.every(c=>shots[c]==='hit');
}
export function shoot(mode,placements,previous,index) {
  if(!validCell(index)||Object.prototype.hasOwnProperty.call(previous,index))return null;
  const piece=placements.find(p=>p.cells.includes(index));
  if(piece&&isDestroyed(mode,piece,previous))return null;
  const shots={...previous};
  let message='Ratare!'; let status='miss';
  const cfg=CONFIGS[mode];
  if(piece){
    const type=cfg.pieces[piece.pieceIndex].type;
    if(type==='plane'&&piece.anchor===index){status='head';message='Avion doborat!';}
    else {status='hit';message=type==='plane'?'Ai nimerit corpul avionului!':'Barca lovita!';}
  }
  shots[index]=status;
  const sunk=placements.filter(p=>isDestroyed(mode,p,shots)).map(p=>p.pieceIndex);
  if(piece&&cfg.pieces[piece.pieceIndex].type==='ship'&&sunk.includes(piece.pieceIndex))message='Barca scufundata!';
  return {shots,status,message,sunk,won:placements.length===cfg.pieces.length&&sunk.length===cfg.pieces.length};
}
export function destroyedPieces(mode,placements,shots) {
  return placements.filter(p=>isDestroyed(mode,p,shots));
}
