import {createMaze,newMazeGame,mazeMove,undoMaze,slide} from './maze.js';
import {CONFIGS,SIZE,pieceCells,canPlace,place,dragAnchor,autoPlace,newBattle,prepareDuel,shoot,destroyedPieces} from './fleet.js';
import {readState,writeState} from './storage.js';
import {MAZE_CATEGORIES,MAZE_PATTERNS,MAZE_SWATCHES,normalizeMazeAppearance,patternPosition,appearanceStyle,appearanceName,hexToRgb,rgbToHex,validColor,patternById} from './maze-styles.js';

const app=document.querySelector('#app');
let state=readState(), view='home', battleMode=null, mazeBoard=null, storageOK=true, toastTimer;
let mazeAnimating=false, queuedMazeDirs=[], mazeMotionToken=0, mazeZoom=1, mazeSaveTimer=null;
let fleetDrag=null, suppressFleetClickUntil=0;
state.mazeAppearance=normalizeMazeAppearance(state.mazeAppearance);
let mazeStyleOpen=false, mazeStyleCategory='colors', mazeDraftColor=state.mazeAppearance.color;
const mazePaintColor=index=>`hsl(${(278+index*4.7)%360}, 82%, 64%)`;
// Measure the centre in board-relative coordinates, including CSS grid gaps.
function mazePlayerCenter(board,row,col){
  const x=(col+.5)/board.cols,y=(row+.5)/board.rows;
  return {'--tx':`${x*100}%`,'--ty':`${y*100}%`,'--gx':x-.5,'--gy':y-.5};
}
function mazePlayerVariables(board,position){
  const row=Math.floor(position/board.cols),col=position%board.cols;
  return Object.entries(mazePlayerCenter(board,row,col)).map(([k,v])=>`${k}:${v}`).join(';');
}
function mazeCameraVariables(board,row,col){
  const cap=1-1/mazeZoom;
  const x=Math.max(0,Math.min(cap,(col+.5)/board.cols-.5/mazeZoom));
  const y=Math.max(0,Math.min(cap,(row+.5)/board.rows-.5/mazeZoom));
  return {x:`${-100*x}%`,y:`${-100*y}%`};
}
function setMazeCamera(board,row,col){
  if(mazeZoom===1)return;
  const pos=mazeCameraVariables(mazeBoard,row,col);
  board.style.setProperty('--camera-x',pos.x);board.style.setProperty('--camera-y',pos.y);
}
function cancelMazeMotion(){mazeMotionToken++;mazeAnimating=false;queuedMazeDirs=[];}
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function save(){
 if(mazeSaveTimer!==null){clearTimeout(mazeSaveTimer);mazeSaveTimer=null;}
 storageOK=writeState(state);
}
function scheduleMazeSave(){
 if(mazeSaveTimer!==null)return;
 // Persist outside the swipe event, so serialising the local undo history cannot delay the first frame.
 mazeSaveTimer=setTimeout(()=>{mazeSaveTimer=null;save();},45);
}
function flushMazeSave(){if(mazeSaveTimer!==null)save();}
function icon(name){return ({back:'←',maze:'◇',planes:'✈',ships:'⚓',offline:'●',up:'↑',right:'→',down:'↓',left:'←',rotate:'↻',undo:'↶',home:'⌂'})[name]||'';}
function topBar(title='',back=false){
  return `<header class="topbar"><div class="brand">${back?`<button class="icon-btn back" data-action="home" aria-label="Înapoi la jocuri">←</button>`:`<div class="brand-mark" aria-hidden="true">P<span>+</span></div>`}<div><div class="brand-name">${title||'Patri Plays'}</div><div class="brand-sub">${back?'Patri Plays':'ARCADĂ PERSONALĂ'}</div></div></div><div class="connection"><i></i><span>${navigator.onLine?'Online':'Offline'}</span></div></header>`;
}
function mainHome(){
 const m=state.maze;
 return topBar()+`<section class="greeting"><div class="eyebrow">JOCURILE NOASTRE</div><h1>Hai să ne jucăm<span>.</span></h1><p>Doua jocuri, un singur telefon. Totul rămâne la voi.</p></section>
  <section class="game-list">
  <button class="game-card maze-card" data-action="open-maze"><div class="game-copy"><span class="game-tag">1 JUCĂTOR · HARD</span><h2>Maze</h2><p>Alunecă până la zid. Colorează fiecare pătrățel.</p><div class="card-foot"><span>${m?`Nivelul ${m.level} · ${m.complete?'completat':'în desfășurare'}`:'Hărți mari, niveluri infinite'}</span><b>→</b></div></div><div class="card-art maze-art" aria-hidden="true"><div class="maze-mini"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div></div></button>
  <button class="game-card battle-card mixed-card" data-action="open-mixed"><div class="game-copy"><span class="game-tag">2 JUCATORI &middot; LOCAL</span><h2>Avioane &amp; Vapoare</h2><p>2 avioane, 3 barci. O singura batalie.</p><div class="card-foot"><span>${state.battles.mixed&&state.battles.mixed.phase!=='finished'?'Partida salvata':'Joaca in doi'}</span><b>&rarr;</b></div></div><div class="card-art mixed-art" aria-hidden="true"><span>&#9992;</span><div class="mini-ship"></div></div></button>
  </section>
  <section class="settings"><div class="settings-top"><div><h3>Jucători</h3><p>Numele folosite în partidele noi.</p></div><span class="small-tag">PE ACELAȘI TELEFON</span></div><div class="name-grid"><label>Jucătorul 1<input maxlength="20" data-player="0" value="${esc(state.players[0])}" placeholder="Patri"></label><label>Jucătorul 2<input maxlength="20" data-player="1" value="${esc(state.players[1])}" placeholder="Tu"></label></div></section>
  <footer class="footer"><span><i></i> Fără conturi. Progres local.</span><span>✦ Patri Plays</span></footer>`;
}
function loadMaze(){
 if(!state.maze)state.maze=newMazeGame(1);
 mazeBoard=createMaze(state.maze.level);save();
 view='maze';render();
}

function mazeStylePreview(a,extra=''){
 const kind=a.mode==='pattern'?'pattern':a.mode==='solid'?'solid':'rainbow';
 return `<span class="maze-style-preview ${kind} ${extra}" style="${appearanceStyle(a)}" aria-hidden="true"></span>`;
}
function mazeStylePanel(){
 if(!mazeStyleOpen)return '';
 const appearance=state.mazeAppearance,rgb=hexToRgb(mazeDraftColor),active=mazeStyleCategory;
 return `<div class="maze-style-overlay"><button class="maze-style-backdrop" data-action="maze-style-close" aria-label="Închide selectorul"></button>
 <section class="maze-style-sheet" role="dialog" aria-modal="true" aria-labelledby="maze-style-title">
 <div class="maze-style-head"><div><h2 id="maze-style-title">Aspectul traseului</h2><p>Alege o culoare sau un model.</p></div><button class="maze-style-close" data-action="maze-style-close" aria-label="Închide">✕</button></div>
 <div class="maze-style-tabs" role="group" aria-label="Categorii">${MAZE_CATEGORIES.map(([id,label])=>`<button data-action="maze-style-category" data-category="${id}" aria-pressed="${active===id}">${label}</button>`).join('')}</div>
 <div class="maze-style-body">${active==='colors'?`<div class="maze-rainbow-row"><div>${mazeStylePreview({...appearance,mode:'rainbow'})}<span><strong>Multicolor</strong><small>Paleta originală</small></span></div><button class="maze-style-use" data-action="maze-style-rainbow" aria-pressed="${appearance.mode==='rainbow'}">${appearance.mode==='rainbow'?'✓ Activ':'Alege'}</button></div>
 <div class="maze-color-custom"><div class="maze-color-top"><label for="maze-color">Culoare personalizată</label><span id="maze-color-hex">${mazeDraftColor.toUpperCase()}</span></div>
 <div class="maze-color-picker"><label class="maze-color-native" aria-label="Alege orice culoare"><input type="color" id="maze-color" value="${mazeDraftColor}"></label>
 <div class="maze-rgb-fields">${['R','G','B'].map((key,i)=>`<label>${key}<input id="maze-rgb-${i}" data-maze-rgb="${i}" type="number" inputmode="numeric" min="0" max="255" step="1" value="${rgb[i]}" aria-label="${key} (0–255)"></label>`).join('')}</div></div>
 <button class="primary-btn maze-apply-color" data-action="maze-style-color">Aplică culoarea</button></div>
 <div class="maze-style-small-label">Culori rapide</div><div class="maze-swatches">${MAZE_SWATCHES.map(color=>`<button data-action="maze-style-swatch" data-color="${color}" aria-label="Culoare ${color}" aria-pressed="${appearance.mode==='solid'&&appearance.color===color}" style="--swatch:${color}">${appearance.mode==='solid'&&appearance.color===color?'✓':''}</button>`).join('')}</div>`:
 `<div class="maze-pattern-grid">${MAZE_PATTERNS.filter(p=>p.category===active).map(p=>`<button class="maze-pattern-card" data-action="maze-style-pattern" data-pattern="${p.id}" aria-pressed="${appearance.mode==='pattern'&&appearance.pattern===p.id}" aria-label="${p.name}"><span class="maze-style-preview pattern" style="--maze-pattern-pos:${patternPosition(p.id)}"></span><span>${p.name}</span>${appearance.mode==='pattern'&&appearance.pattern===p.id?'<b>✓</b>':''}</button>`).join('')}</div>`}
 </div></section></div>`;
}
function selectMazeAppearance(value){
 state.mazeAppearance=normalizeMazeAppearance({...state.mazeAppearance,...value});
 mazeStyleOpen=false;save();render();document.querySelector('.maze-style-trigger')?.focus?.({preventScroll:true});
}
function updateMazeColorDraft(target){
 if(!mazeStyleOpen)return;
 const picker=document.querySelector('#maze-color'), inputs=[0,1,2].map(i=>document.querySelector('#maze-rgb-'+i));
 if(!picker||inputs.some(x=>!x))return;
 if(target.id==='maze-color'&&validColor(target.value)){
  mazeDraftColor=target.value.toLowerCase();hexToRgb(mazeDraftColor).forEach((value,i)=>inputs[i].value=value);
 }else if(target.dataset?.mazeRgb!==undefined){
  const hex=rgbToHex(inputs.map(x=>x.value));
  if(!hex){const apply=document.querySelector('[data-action="maze-style-color"]');if(apply)apply.disabled=true;return;}
  mazeDraftColor=hex;picker.value=hex;
 }else return;
 const hexLabel=document.querySelector('#maze-color-hex');if(hexLabel)hexLabel.textContent=mazeDraftColor.toUpperCase();
 const apply=document.querySelector('[data-action="maze-style-color"]');if(apply)apply.disabled=false;
}

function renderMaze(){
 const g=state.maze,b=mazeBoard,appearance=state.mazeAppearance;
 const camera=mazeCameraVariables(b,Math.floor(g.position/b.cols),g.position%b.cols);
 const painted=new Map(g.painted.map((cell,index)=>[cell,mazePaintColor(index)])), percent=Math.round(g.painted.length/b.total*100);
 const cells=b.walls.map((wall,i)=>`<div class="maze-cell${wall?' wall':painted.has(i)?' painted':''}"${painted.has(i)?` style="--paint:${painted.get(i)}"`:''}></div>`).join('');
 return topBar('Maze',true)+`<section class="game-heading"><div><div class="eyebrow">NIVEL ${g.level} · FOARTE DIFICIL</div><h1>${g.complete?'Bravo!':'Colorează tot'}</h1></div><div class="maze-meta"><strong id="maze-moves">${g.moves}</strong><span>mutări</span></div></section>
 <div class="progress-label"><span id="maze-paint-count">${g.painted.length} / ${b.total} celule</span><strong id="maze-progress-percent">${percent}%</strong></div><div class="progress"><div id="maze-progress-fill" style="width:${percent}%"></div></div>
 <div class="maze-zoom-bar"><button class="maze-style-trigger" data-action="maze-style-open" aria-haspopup="dialog">${mazeStylePreview(appearance)}<span>Aspect <small>${appearanceName(appearance)}</small></span><b>⌄</b></button><button class="maze-zoom-btn" aria-pressed="${mazeZoom!==1}" data-action="maze-zoom">${mazeZoom===1?'&#x2295; Mareste 1.45&times;':'&#x2296; Harta completa'}</button></div>
 <div class="maze-board-wrap"><div class="maze-viewport" style="--cols:${b.cols};--rows:${b.rows}"><div id="maze-board" class="maze-board" data-paint-mode="${appearance.mode}" style="--cols:${b.cols};--rows:${b.rows};--zoom:${mazeZoom};--camera-x:${camera.x};--camera-y:${camera.y};${appearanceStyle(appearance)}" role="img" aria-label="Labirint ${b.cols} pe ${b.rows}, ${percent}% colorat">${cells}<div id="maze-player" class="maze-player" style="${mazePlayerVariables(b,g.position)}" aria-hidden="true"><i></i></div></div></div></div>
 ${g.complete?`<div class="result-banner"><div class="celebration">✦</div><div><h2>Nivel completat!</h2><p>Ai colorat toate celulele în ${g.moves} mutări.</p></div></div><button class="primary-btn full" data-action="maze-next">Următorul nivel →</button>`:`<div class="maze-controls"><div class="direction-pad"><span></span><button aria-label="Sus" data-action="maze-move" data-dir="0">↑</button><span></span><button aria-label="Stânga" data-action="maze-move" data-dir="3">←</button><span class="pad-center">◇</span><button aria-label="Dreapta" data-action="maze-move" data-dir="1">→</button><span></span><button aria-label="Jos" data-action="maze-move" data-dir="2">↓</button><span></span></div><div class="maze-tools"><button class="secondary-btn" data-action="maze-undo" ${!g.history.length?'disabled':''}>↶ Înapoi o mutare</button><button class="secondary-btn" data-action="maze-reset">↻ Reia nivelul</button></div></div><p class="hint">Glisează pe hartă sau folosește săgețile. Te oprești numai la zid.</p>`}
 <div class="small-note">Hartă ${b.cols} × ${b.rows} · ${b.stopCount} poziții de oprire</div>${mazeStylePanel()}`;
}
function activeBattle(){return state.battles[battleMode];}
function openBattle(mode){battleMode=mode; if(!state.battles[mode])state.battles[mode]=newBattle(mode,[...state.players]);prepareDuel(state.battles[mode]);save();view='battle';render();}
function boardHTML(cells,opts={}){
 const labels='ABCDEFGHIJKL';
 return `<div ${opts.setup?'id="setup-grid"':''} class="fleet-grid${opts.setup?' setup-grid':''}" style="--fleet-size:${SIZE}" aria-label="${opts.label||'Tabla de joc'}"><span></span>${Array.from({length:SIZE},(_,c)=>`<span class="coord">${c+1}</span>`).join('')}${Array.from({length:SIZE},(_,r)=>`<span class="coord">${labels[r]}</span>${Array.from({length:SIZE},(_,c)=>{let i=r*SIZE+c,v=cells[i]||{};return `<button class="fleet-cell ${v.cls||''}" data-cell="${i}" ${opts.attacker!==undefined?`data-attacker="${opts.attacker}"`:""} ${v.pieceIndex!==undefined?`data-piece="${v.pieceIndex}"`:''} data-action="${opts.action||''}" ${v.disabled?'disabled':''} aria-label="${labels[r]}${c+1}${v.label?', '+v.label:''}">${v.text||''}</button>`;}).join('')}`).join('')}</div>`;
}
function pickPiece(b,index){
 if(!Number.isInteger(index)||!CONFIGS[b.mode].pieces[index])return;
 const existing=b.placements[b.setupPlayer].find(p=>p.pieceIndex===index);
 if(b.selectedPiece!==index||existing)b.rotation=existing?.rotation??0;
 b.selectedPiece=index;
}
function finishPlacement(b,index,result){
 const wasPlaced=b.placements[b.setupPlayer].some(p=>p.pieceIndex===index);
 b.placements[b.setupPlayer]=result;
 const next=CONFIGS[b.mode].pieces.findIndex((_,i)=>!result.some(p=>p.pieceIndex===i));
 pickPiece(b,!wasPlaced&&next>=0?next:index);
}
function miniPiece(b,index,list){
 const piece=CONFIGS[b.mode].pieces[index],placed=list.find(p=>p.pieceIndex===index);
 const rotation=placed?.rotation??(b.selectedPiece===index?b.rotation:0),anchor=6*SIZE+6;
 const cells=pieceCells(b.mode,index,anchor,rotation),rows=cells.map(i=>Math.floor(i/SIZE)),cols=cells.map(i=>i%SIZE);
 const minR=Math.min(...rows),minC=Math.min(...cols),height=Math.max(...rows)-minR+1,width=Math.max(...cols)-minC+1;
 return `<span class="piece-preview ${piece.type==='plane'?'plane-preview':'boat-preview'}" aria-hidden="true"><span class="piece-shape" style="--mini-width:${width}">${Array.from({length:height*width},(_,i)=>{const cell=(minR+Math.floor(i/width))*SIZE+minC+i%width;return `<i class="${cells.includes(cell)?'solid':''}${piece.type==='plane'&&cell===anchor?' cabin':''}"></i>`;}).join('')}</span></span>`;
}
function handoff(b){
 return topBar(CONFIGS[b.mode].label,true)+`<section class="handoff"><div class="handoff-icon">↔</div><div class="eyebrow">PREDAREA TELEFONULUI</div><h1>${esc(b.players[b.nextPlayer])}</h1><p>Este rândul tău. Asigură-te că celălalt jucător nu vede ecranul.</p><button class="primary-btn full" data-action="handoff-continue">Sunt gata →</button><button class="text-btn" data-action="home">Înapoi la jocuri</button></section>`;
}
function renderSetup(b){
 const cfg=CONFIGS[b.mode], list=b.placements[b.setupPlayer], full=list.length===cfg.pieces.length;
 const selected=cfg.pieces[b.selectedPiece]??cfg.pieces[0], selectedPlaced=list.find(p=>p.pieceIndex===b.selectedPiece);
 const cells=Array.from({length:SIZE*SIZE},()=>({}));
 for(const p of list){
   const type=cfg.pieces[p.pieceIndex].type;
   for(const i of p.cells)cells[i]={cls:`placed ${type==='plane'?'plane-cell':'boat-cell'}${type==='plane'&&i===p.anchor?' head':''}${p.pieceIndex===b.selectedPiece?' selected-cell':''}`,text:type==='plane'&&i===p.anchor?'&#9670;':'',pieceIndex:p.pieceIndex,label:cfg.pieces[p.pieceIndex].name+(type==='plane'&&i===p.anchor?', cabina':'')};
 }
 return topBar(cfg.label,true)+`<section class="game-heading"><div><div class="eyebrow">AMPLASARE SECRETA &middot; ${b.setupPlayer+1}/2</div><h1>${esc(b.players[b.setupPlayer])}</h1></div><div class="maze-meta"><strong>${list.length}/${cfg.pieces.length}</strong><span>amplasate</span></div></section>
 <p class="game-instruction">Trage o piesa pe tabla sau muta una deja amplasata.</p>
 <div class="piece-palette" aria-label="Piesele tale">${cfg.pieces.map((piece,i)=>{const placed=list.some(p=>p.pieceIndex===i);return `<button class="piece-chip${b.selectedPiece===i?' active':''}${placed?' on-board':''}" data-action="select-piece" data-piece="${i}" aria-pressed="${b.selectedPiece===i}" aria-label="${piece.name}${placed?', amplasata':', neamplasata'}">${miniPiece(b,i,list)}<span>${piece.name}</span><small>${placed?'&#10003; Pe tabla':piece.type==='plane'?'10 celule':piece.length+' celule'}</small></button>`;}).join('')}</div>
 <div class="board-shell setup-shell">${boardHTML(cells,{action:'select-placement',setup:true,label:'Tabla ta secreta, 12 pe 12'})}</div>
 <div class="placement-bar"><div><div class="eyebrow">PIESA SELECTATA</div><strong>${selected.name}</strong><span class="selected-tip">${selectedPlaced?'Trage sau atinge o celula libera.':'Trage din paleta sau atinge tabla.'}</span></div><button class="secondary-btn compact" data-action="rotate">&#8635; Roteste</button></div>
 <div class="setup-actions"><button class="secondary-btn" data-action="undo-placement" ${!selectedPlaced?'disabled':''}>Elimina piesa</button><button class="secondary-btn" data-action="auto-place">Amplasare aleatorie</button></div>
 <button class="primary-btn full" data-action="setup-ready" ${full?'':'disabled'}>${full?(b.setupPlayer===0?'Gata, preda telefonul &rarr;':'Incepe batalia &rarr;'):'Amplaseaza toate piesele'}</button>
 <p class="hint" id="drag-feedback">Piesele nu se pot suprapune. Marcam cabina avionului cu &#9670;; barca se scufunda doar dupa toate loviturile.</p>`;
}
function duelBoard(b,attacker){
 const cfg=CONFIGS[b.mode], opponent=1-attacker, shots=b.shots[attacker], destroyed=destroyedPieces(b.mode,b.placements[opponent],shots);
 const sunkCells=new Set(destroyed.flatMap(p=>p.cells)),active=b.turn===attacker;
 const cells=Array.from({length:SIZE*SIZE},(_,i)=>{
   const hit=shots[i], sunk=sunkCells.has(i), disabled=!active||!!hit||sunk;
   if(sunk)return {cls:'sunk',text:hit==='head'?'&#9670;':'&times;',label:'distrus',disabled};
   if(hit==='miss')return {cls:'miss',text:'&middot;',label:'ratare',disabled};
   if(hit==='hit')return {cls:'hit',text:'&bull;',label:'lovitura',disabled};
   return {disabled};
 });
 const planes=destroyed.filter(p=>cfg.pieces[p.pieceIndex].type==='plane').length, ships=destroyed.length-planes;
 const last=b.lastShots?.[attacker];
 return `<section class="duel-side ${attacker===0?'duel-top':'duel-bottom'} ${active?'is-active':'is-waiting'}" aria-label="Tabla de atac a lui ${esc(b.players[attacker])}">
  <div class="duel-heading"><div class="duel-player"><strong>${esc(b.players[attacker])}</strong><span>${active?'RANDUL TAU':'ASTEPTA'}</span></div><div class="duel-score" aria-label="${planes} din 2 avioane si ${ships} din 3 barci distruse"><span>&#9992; ${planes}/2</span><span>&#9644; ${ships}/3</span></div></div>
  <div class="board-shell duel-board-shell">${boardHTML(cells,{action:'fire',attacker,label:`Tabla de atac a lui ${esc(b.players[attacker])}, 12 pe 12`})}</div>
  <div class="duel-status${last&&last.status!=='miss'?' successful':''}" aria-live="polite">${active&&last&&last.status!=='miss'?esc(last.message)+' Mai trage!':active?'Alege o celula':last?esc(last.message):'Asteapta mutarea adversarului'}</div>
 </section>`;
}
function renderPlay(b){
 return `<div class="duel-arena">${duelBoard(b,0)}<div class="duel-divider"><button class="duel-icon" data-action="home" aria-label="Inapoi la jocuri">&larr;</button><div class="duel-turn"><span aria-hidden="true">${b.turn===0?'&uarr;':'&darr;'}</span><strong>Randul lui ${esc(b.players[b.turn])}</strong></div><button class="duel-icon" data-action="restart-battle" aria-label="Incepe alta partida">&#8635;</button></div>${duelBoard(b,1)}</div>`;
}
function renderFinished(b){
 return topBar(CONFIGS[b.mode].label,true)+`<section class="handoff"><div class="trophy">&#127942;</div><div class="eyebrow">VICTORIE</div><h1>${esc(b.players[b.winner])} castiga!</h1><p>Ambele avioane si toate cele trei barci ale adversarului au fost distruse.</p><button class="primary-btn full" data-action="new-battle">Joaca din nou</button><button class="secondary-btn full" data-action="home">Toate jocurile</button></section>`;
}
function renderBattle(){const b=activeBattle();return b.phase==='setup'?renderSetup(b):b.phase==='handoff'?handoff(b):b.phase==='finished'?renderFinished(b):renderPlay(b);}
function render(){
 fleetDrag=null;
 if(mazeAnimating)cancelMazeMotion();
 app.className=view==='maze'?'app maze-app':view==='battle'&&activeBattle()?.phase==='play'?'app duel-app':'app';
 app.innerHTML=(view==='home'?mainHome():view==='maze'?renderMaze():renderBattle())+`<div id="toast" class="toast" role="status"></div>`;
 if(!storageOK)showToast('Stocarea locală nu este disponibilă.');
 if(view==='maze')bindSwipe();
}
function showToast(message){const el=document.querySelector('#toast');if(!el)return;el.textContent=message;el.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('visible'),2500);}
function moveMaze(dir){
 if(view!=='maze'||state.maze.complete||mazeStyleOpen)return;
 if(mazeAnimating){if(queuedMazeDirs.length<2)queuedMazeDirs.push(dir);else queuedMazeDirs[1]=dir;return;}
 const prev=state.maze, movement=slide(mazeBoard,prev.position,dir), next=mazeMove(prev,mazeBoard,dir);
 if(next===prev){if(queuedMazeDirs.length)moveMaze(queuedMazeDirs.shift());return;}
 next.history=next.history.slice(-35);
 state.maze=next;if(next.complete)state.mazeCompleted++;
 const board=document.querySelector('#maze-board'),player=document.querySelector('#maze-player');
 if(!board||!player||typeof requestAnimationFrame!=='function'||window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches){save();render();return;}
 const cellNodes=board.querySelectorAll('.maze-cell'),painted=new Set(prev.painted);
 const palette=new Map(next.painted.map((cell,index)=>[cell,mazePaintColor(index)]));
 const count=document.querySelector('#maze-paint-count'),progress=document.querySelector('#maze-progress-percent'),fill=document.querySelector('#maze-progress-fill'),moves=document.querySelector('#maze-moves');
 if(moves)moves.textContent=next.moves;
 const undo=document.querySelector('[data-action="maze-undo"]');if(undo)undo.disabled=false;
 const fromRow=Math.floor(prev.position/mazeBoard.cols),fromCol=prev.position%mazeBoard.cols;
 const toRow=Math.floor(next.position/mazeBoard.cols),toCol=next.position%mazeBoard.cols;
 const duration=Math.min(440,Math.max(105,75+movement.path.length*17));
 let started=null,traversed=0;
 const token=++mazeMotionToken;
 mazeAnimating=true;player.classList.add('sliding');
 function step(now){
   if(token!==mazeMotionToken||view!=='maze')return;
   if(started===null)started=now-12;
   const t=Math.min(1,(now-started)/duration);
   const easing=1-(1-t)*(1-t);
   const row=fromRow+(toRow-fromRow)*easing,col=fromCol+(toCol-fromCol)*easing;
   for(const [key,value] of Object.entries(mazePlayerCenter(mazeBoard,row,col)))player.style.setProperty(key,value);
   setMazeCamera(board,row,col);
   const crossed=Math.min(movement.path.length,Math.floor(easing*movement.path.length+.001));
   while(traversed<crossed){
     const idx=movement.path[traversed++];
     if(painted.has(idx))continue;
     painted.add(idx);
     const cell=cellNodes[idx];
     if(cell){cell.style.setProperty('--paint',palette.get(idx));cell.classList.add('painted','fresh');}
   }
   const percent=Math.round(painted.size/mazeBoard.total*100);
   if(count)count.textContent=`${painted.size} / ${mazeBoard.total} celule`;
   if(progress)progress.textContent=`${percent}%`;
   if(fill)fill.style.width=`${percent}%`;
   if(t<1){requestAnimationFrame(step);return;}
   mazeAnimating=false;player.classList.remove('sliding');
   board.setAttribute('aria-label',`Labirint ${mazeBoard.cols} pe ${mazeBoard.rows}, ${percent}% colorat`);
   if(next.complete){flushMazeSave();queuedMazeDirs=[];render();}
   else if(queuedMazeDirs.length)moveMaze(queuedMazeDirs.shift());
 }
 requestAnimationFrame(step);scheduleMazeSave();
}
function bindSwipe(){
 const board=document.querySelector('#maze-board');let gesture=null;
 const direction=e=>{
   if(!gesture||gesture.id!==e.pointerId||gesture.used)return;
   const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;
   if(Math.max(Math.abs(dx),Math.abs(dy))<10)return;
   gesture.used=true;
   moveMaze(Math.abs(dx)>Math.abs(dy)?(dx>0?1:3):(dy>0?2:0));
 };
 board.addEventListener('pointerdown',e=>{
   if(gesture||e.isPrimary===false||e.button!==0)return;
   gesture={id:e.pointerId,x:e.clientX,y:e.clientY,used:false};
   board.setPointerCapture?.(e.pointerId);
 });
 board.addEventListener('pointermove',direction);
 board.addEventListener('pointerup',e=>{direction(e);if(gesture?.id===e.pointerId)gesture=null;});
 const cancel=e=>{if(gesture?.id===e.pointerId)gesture=null;};
 board.addEventListener('pointercancel',cancel);board.addEventListener('lostpointercapture',cancel);
 board.addEventListener('animationend',e=>{if(e.animationName==='maze-sparkle')e.target.classList.remove('fresh');});
}
function perform(action,el){
 if(action==='maze-style-open'){flushMazeSave();mazeStyleOpen=true;mazeDraftColor=state.mazeAppearance.color;mazeStyleCategory=state.mazeAppearance.mode==='pattern'?(patternById(state.mazeAppearance.pattern)?.category||'colors'):'colors';render();document.querySelector('.maze-style-close')?.focus?.({preventScroll:true});return;}
 if(action==='maze-style-close'){mazeStyleOpen=false;render();document.querySelector('.maze-style-trigger')?.focus?.({preventScroll:true});return;}
 if(action==='maze-style-category'){if(MAZE_CATEGORIES.some(([id])=>id===el.dataset.category)){mazeStyleCategory=el.dataset.category;render();}return;}
 if(action==='maze-style-pattern'){if(patternById(el.dataset.pattern))selectMazeAppearance({mode:'pattern',pattern:el.dataset.pattern});return;}
 if(action==='maze-style-rainbow'){selectMazeAppearance({mode:'rainbow'});return;}
 if(action==='maze-style-swatch'){if(validColor(el.dataset.color))selectMazeAppearance({mode:'solid',color:el.dataset.color});return;}
 if(action==='maze-style-color'){selectMazeAppearance({mode:'solid',color:mazeDraftColor});return;}
 if(action==='home'){flushMazeSave();mazeStyleOpen=false;view='home';render();window.scrollTo(0,0);return;}
 if(action==='open-maze'){loadMaze();window.scrollTo(0,0);return;}
 if(action==='open-mixed'){openBattle('mixed');window.scrollTo(0,0);return;}
 if(action==='maze-move'){moveMaze(Number(el.dataset.dir));return;}
 if(action==='maze-zoom'){flushMazeSave();mazeZoom=mazeZoom===1?1.45:1;render();return;}
 if(action==='maze-undo'){state.maze=undoMaze(state.maze);save();render();return;}
 if(action==='maze-reset'){if(confirm('Reiei nivelul de la început?')){state.maze=newMazeGame(state.maze.level);save();render();}return;}
 if(action==='maze-next'){state.maze=newMazeGame(state.maze.level+1);mazeBoard=createMaze(state.maze.level);save();render();window.scrollTo(0,0);return;}
 const b=battleMode&&activeBattle();if(!b)return;
 if(action==='select-piece'){
   if(b.phase!=='setup')return;pickPiece(b,Number(el.dataset.piece));
 }
 else if(action==='select-placement'){
   if(b.phase!=='setup')return;
   const list=b.placements[b.setupPlayer],cell=Number(el.dataset.cell),existing=list.find(p=>p.cells.includes(cell));
   if(existing)pickPiece(b,existing.pieceIndex);
   else {
     const result=place(b.mode,list,cell,b.rotation,b.selectedPiece);
     if(!result){showToast('Pozitie invalida. Incearca alt loc.');return;}
     finishPlacement(b,b.selectedPiece,result);
   }
 }
 else if(action==='rotate'){
   if(b.phase!=='setup')return;
   const selected=CONFIGS[b.mode].pieces[b.selectedPiece],list=b.placements[b.setupPlayer];
   const rotation=(b.rotation+1)%selected.rotations,existing=list.find(p=>p.pieceIndex===b.selectedPiece);
   if(existing){const result=place(b.mode,list,existing.anchor,rotation,b.selectedPiece);if(!result){showToast('Nu incape rotita aici. Muta piesa mai intai.');return;}b.placements[b.setupPlayer]=result;}
   b.rotation=rotation;
 }
 else if(action==='undo-placement'){
   if(b.phase!=='setup')return;b.placements[b.setupPlayer]=b.placements[b.setupPlayer].filter(p=>p.pieceIndex!==b.selectedPiece);
 }
 else if(action==='auto-place'){
   if(b.phase!=='setup')return;b.placements[b.setupPlayer]=autoPlace(b.mode);pickPiece(b,0);
 }
 else if(action==='setup-ready'){
   if(b.phase!=='setup'||b.placements[b.setupPlayer].length!==CONFIGS[b.mode].pieces.length)return;
   if(b.setupPlayer===0){b.phase='handoff';b.nextPlayer=1;b.nextPhase='setup';}
   else{b.phase='play';b.turn=0;b.pending=null;b.nextPlayer=null;b.nextPhase=null;prepareDuel(b);window.scrollTo(0,0);}
 }
 else if(action==='handoff-continue'){
   if(b.phase!=='handoff')return;
   if(b.nextPhase==='play')prepareDuel(b);
   else{b.phase='setup';b.setupPlayer=b.nextPlayer;b.rotation=0;b.selectedPiece=0;b.nextPhase=null;b.nextPlayer=null;}
   window.scrollTo(0,0);
 }
 else if(action==='fire'){
   const attacker=Number(el.dataset.attacker);
   if(b.phase!=='play'||attacker!==b.turn)return;
   const idx=Number(el.dataset.cell),result=shoot(b.mode,b.placements[1-attacker],b.shots[attacker],idx);if(!result)return;
   b.shots[attacker]=result.shots;b.lastShots[attacker]={message:result.message,status:result.status};
   if(result.won){b.winner=attacker;b.phase='finished';window.scrollTo(0,0);}
   else if(result.status==='miss')b.turn=1-attacker;
 }
 else if(action==='new-battle'||action==='restart-battle'){if(action==='restart-battle'&&!confirm('Începi o partidă nouă? Partida curentă va fi pierdută.'))return;state.battles[b.mode]=newBattle(b.mode,[...state.players]);}
 else return;
 save();render();
}
// Drag-and-drop uses pointer events (touch, mouse and pen). Invalid drops leave the fleet intact.
function setupBattle(){return view==='battle'&&activeBattle()?.phase==='setup'?activeBattle():null;}
function pointToFleetCell(x,y){
 const grid=document.querySelector('#setup-grid');
 const first=grid?.querySelector('[data-cell="0"]')?.getBoundingClientRect();
 const last=grid?.querySelector(`[data-cell="${SIZE*SIZE-1}"]`)?.getBoundingClientRect();
 if(!first||!last||x<first.left||x>last.right||y<first.top||y>last.bottom)return null;
 const c=Math.max(0,Math.min(SIZE-1,Math.round((x-first.left-first.width/2)/((last.left-first.left)/(SIZE-1)))));
 const r=Math.max(0,Math.min(SIZE-1,Math.round((y-first.top-first.height/2)/((last.top-first.top)/(SIZE-1)))));
 return r*SIZE+c;
}
function previewDrag(d,target){
 const b=setupBattle();if(!b)return;
 const anchor=target===null?null:d.grabbed===null?target:dragAnchor(d.anchor,d.grabbed,target);
 if(d.lastTarget===target&&d.previewed)return;
 d.lastTarget=target;d.previewed=true;
 const list=b.placements[b.setupPlayer],ghost=anchor===null?null:pieceCells(b.mode,d.index,anchor,d.rotation);
 d.valid=anchor!==null&&!!canPlace(b.mode,list,anchor,d.rotation,d.index);d.dropAnchor=anchor;
 const grid=document.querySelector('#setup-grid'); if(!grid)return;
 const old=new Set(list.find(p=>p.pieceIndex===d.index)?.cells||[]), preview=new Set(ghost||[]);
 grid.querySelectorAll('.fleet-cell').forEach((el,i)=>{
   el.classList.toggle('drag-source',old.has(i));
   el.classList.toggle('drag-ghost',preview.has(i)&&d.valid);
   el.classList.toggle('drag-invalid',(preview.has(i)||(!ghost&&target===i))&&!d.valid);
 });
 const tip=document.querySelector('#drag-feedback');if(tip)tip.textContent=target===null?'Trage piesa pe tabla.':d.valid?'Elibereaza pentru a amplasa piesa.':'Pozitie invalida; piesa ramane la locul ei.';
}
app.addEventListener('pointerdown',e=>{
 const b=setupBattle();if(!b||fleetDrag||e.button!==0||e.isPrimary===false)return;
 const source=e.target.closest('[data-action="select-piece"], #setup-grid [data-piece]');if(!source)return;
 const index=Number(source.dataset.piece),existing=b.placements[b.setupPlayer].find(p=>p.pieceIndex===index);
 const grabbed=source.dataset.cell!==undefined?Number(source.dataset.cell):null;
 fleetDrag={id:e.pointerId,index,grabbed,anchor:existing?.anchor,rotation:existing?.rotation??(b.selectedPiece===index?b.rotation:0),x:e.clientX,y:e.clientY,moved:false};
 source.setPointerCapture?.(e.pointerId);
});
app.addEventListener('pointermove',e=>{
 const d=fleetDrag;if(!d||d.id!==e.pointerId)return;
 if(!d.moved&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<6)return;
 d.moved=true;e.preventDefault();previewDrag(d,pointToFleetCell(e.clientX,e.clientY));
});
app.addEventListener('pointerup',e=>{
 const d=fleetDrag;if(!d||d.id!==e.pointerId)return;fleetDrag=null;
 if(!d.moved)return;
 const b=setupBattle();if(!b)return;
 suppressFleetClickUntil=Date.now()+400;
 const target=pointToFleetCell(e.clientX,e.clientY);
 const anchor=target===null?null:d.grabbed===null?target:dragAnchor(d.anchor,d.grabbed,target);
 const result=anchor===null?null:place(b.mode,b.placements[b.setupPlayer],anchor,d.rotation,d.index);
 if(result){finishPlacement(b,d.index,result);save();render();}
 else {render();showToast('Amplasare invalida. Piesa nu a fost mutata.');}
});
app.addEventListener('pointercancel',e=>{if(fleetDrag?.id===e.pointerId){const moved=fleetDrag.moved;fleetDrag=null;if(moved)render();}});
app.addEventListener('click',e=>{const el=e.target.closest('[data-action]');if(el&&!el.disabled&&el.dataset.action){if(Date.now()<suppressFleetClickUntil&&['select-piece','select-placement'].includes(el.dataset.action))return;perform(el.dataset.action,el)}});
app.addEventListener('input',e=>{if(e.target.id==='maze-color'||e.target.dataset?.mazeRgb!==undefined)updateMazeColorDraft(e.target);});
app.addEventListener('change',e=>{if(e.target.id==='maze-color'||e.target.dataset?.mazeRgb!==undefined){updateMazeColorDraft(e.target);return;}if(e.target.matches('[data-player]')){const i=Number(e.target.dataset.player);state.players[i]=e.target.value.trim()||['Patri','Tu'][i];save();e.target.value=state.players[i];}});
window.addEventListener('keydown',e=>{if(mazeStyleOpen){if(e.key==='Escape'){mazeStyleOpen=false;render();}return;}if(view==='maze'&&['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].includes(e.key)){e.preventDefault();moveMaze(['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].indexOf(e.key));}});
window.addEventListener('online',render);window.addEventListener('offline',render);
window.addEventListener('pagehide',flushMazeSave);
document.addEventListener?.('visibilitychange',()=>{if(document.visibilityState==='hidden')flushMazeSave();});
if('serviceWorker' in navigator){
 const alreadyControlled=!!navigator.serviceWorker.controller;
 let refreshing=false;
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(alreadyControlled&&!refreshing){refreshing=true;window.location.reload();}});
 window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').then(registration=>registration.update()).catch(()=>{}));
}
render();


