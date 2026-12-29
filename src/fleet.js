export const SIZE=10;
export const CONFIGS={
  planes:{label:'Avioane',pieces:[{name:'Avion 1'},{name:'Avion 2'},{name:'Avion 3'}],rotations:4,icon:'✈'},
  ships:{label:'Vapoare',pieces:[{name:'Portavion',length:5},{name:'Crucișător',length:4},{name:'Distrugător',length:3},{name:'Submarin',length:3},{name:'Vedetă',length:2}],rotations:2,icon:'⛵'}
};
const PLANE=[[0,0],[1,-2],[1,-1],[1,0],[1,1],[1,2],[2,0],[3,-1],[3,0],[3,1]];
export function pieceCells(mode,pieceIndex,anchor,rotation) {
  const r=Math.floor(anchor/SIZE),c=anchor%SIZE;
  const cfg=CONFIGS[mode];
  const offsets=mode==='planes'?PLANE:Array.from({length:cfg.pieces[pieceIndex].length},(_,i)=>[0,i]);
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
export function canPlace(mode, placements, anchor, rotation) {
  const cells=pieceCells(mode,placements.length,anchor,rotation);
  if(!cells)return null;
  const occupied=new Set(placements.flatMap(p=>p.cells));
  return cells.every(c=>!occupied.has(c))?cells:null;
}
export function place(mode,placements,anchor,rotation) {
  if(placements.length>=CONFIGS[mode].pieces.length)return null;
  const cells=canPlace(mode,placements,anchor,rotation);
  if(!cells)return null;
  return [...placements,{anchor,rotation,cells}];
}
export function autoPlace(mode,rng=Math.random) {
  const cfg=CONFIGS[mode];
  for(let tries=0;tries<300;tries++){
    let list=[];
    for(let n=0;n<cfg.pieces.length;n++){
      const options=[];
      for(let anchor=0;anchor<SIZE*SIZE;anchor++)for(let rot=0;rot<cfg.rotations;rot++){
        const cells=canPlace(mode,list,anchor,rot);
        if(cells)options.push({anchor,rotation:rot,cells});
      }
      if(!options.length)break;
      list.push(options[Math.floor(rng()*options.length)]);
    }
    if(list.length===cfg.pieces.length)return list;
  }
  throw new Error('Nu am putut amplasa piesele.');
}
export function newBattle(mode,players=['Patri','Tu']) {
  return {mode,players,phase:'setup',setupPlayer:0,turn:0,placements:[[],[]],shots:[{},{}],rotation:0,selected:null,pending:null,winner:null,nextPhase:null,nextPlayer:null};
}
export function shoot(mode,placements,previous,index) {
  if(Object.prototype.hasOwnProperty.call(previous,index))return null;
  const pieceIndex=placements.findIndex(p=>p.cells.includes(index));
  const shots={...previous};
  let message='Ratare!'; let status='miss';
  if(pieceIndex>=0){
    const piece=placements[pieceIndex];
    if(mode==='planes' && piece.anchor===index){status='head';message='Avion doborât!';}
    else {status='hit';message=mode==='planes'?'Ai nimerit corpul avionului!':'Lovitură!';}
  }
  shots[index]=status;
  const sunk=placements.map((p,i)=>{
    const destroyed=mode==='planes'?shots[p.anchor]==='head':p.cells.every(c=>shots[c]==='hit');
    return destroyed?i:-1;
  }).filter(i=>i>=0);
  if(mode==='ships' && pieceIndex>=0 && sunk.includes(pieceIndex))message=CONFIGS.ships.pieces[pieceIndex].name+' scufundat!';
  return {shots,status,message,sunk,won:sunk.length===placements.length};
}
export function destroyedPieces(mode,placements,shots) {
  return placements.filter(p=>mode==='planes'?shots[p.anchor]==='head':p.cells.every(c=>shots[c]==='hit'));
}

