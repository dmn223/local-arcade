import {createMaze,newMazeGame,mazeMove,undoMaze,slide} from './maze.js';
import {CONFIGS,SIZE,pieceCells,canPlace,place,autoPlace,newBattle,shoot,destroyedPieces} from './fleet.js';
import {readState,writeState} from './storage.js';

const app=document.querySelector('#app');
let state=readState(), view='home', battleMode=null, mazeBoard=null, storageOK=true, toastTimer;
let mazeAnimating=false, queuedMazeDir=null, mazeMotionToken=0;
const mazePaintColor=index=>`hsl(${(278+index*4.7)%360}, 82%, 64%)`;
function mazePlayerVariables(board,position){
  const row=Math.floor(position/board.cols),col=position%board.cols;
  return `--px:${(col+.5)*100/board.cols}%;--py:${(row+.5)*100/board.rows}%`;
}
function cancelMazeMotion(){mazeMotionToken++;mazeAnimating=false;queuedMazeDir=null;}
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function save(){storageOK=writeState(state);}
function icon(name){return ({back:'←',maze:'◇',planes:'✈',ships:'⚓',offline:'●',up:'↑',right:'→',down:'↓',left:'←',rotate:'↻',undo:'↶',home:'⌂'})[name]||'';}
function topBar(title='',back=false){
  return `<header class="topbar"><div class="brand">${back?`<button class="icon-btn back" data-action="home" aria-label="Înapoi la jocuri">←</button>`:`<div class="brand-mark" aria-hidden="true">P<span>+</span></div>`}<div><div class="brand-name">${title||'Patri Plays'}</div><div class="brand-sub">${back?'Patri Plays':'ARCADĂ PERSONALĂ'}</div></div></div><div class="connection"><i></i><span>${navigator.onLine?'Online':'Offline'}</span></div></header>`;
}
function mainHome(){
 const m=state.maze;
 return topBar()+`<section class="greeting"><div class="eyebrow">JOCURILE NOASTRE</div><h1>Hai să ne jucăm<span>.</span></h1><p>Trei jocuri, un singur telefon. Totul rămâne la voi.</p></section>
  <section class="game-list">
  <button class="game-card maze-card" data-action="open-maze"><div class="game-copy"><span class="game-tag">1 JUCĂTOR · HARD</span><h2>Maze</h2><p>Alunecă până la zid. Colorează fiecare pătrățel.</p><div class="card-foot"><span>${m?`Nivelul ${m.level} · ${m.complete?'completat':'în desfășurare'}`:'Hărți mari, niveluri infinite'}</span><b>→</b></div></div><div class="card-art maze-art" aria-hidden="true"><div class="maze-mini"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div></div></button>
  <button class="game-card battle-card planes-card" data-action="open-planes"><div class="game-copy"><span class="game-tag">2 JUCĂTORI · LOCAL</span><h2>Avioane</h2><p>Găsește cabina avionului advers.</p><div class="card-foot"><span>${state.battles.planes&&state.battles.planes.phase!=='finished'?'Partidă salvată':'Joacă în doi'}</span><b>→</b></div></div><div class="card-art plane-art" aria-hidden="true"><span>✈</span></div></button>
  <button class="game-card battle-card ships-card" data-action="open-ships"><div class="game-copy"><span class="game-tag">2 JUCĂTORI · LOCAL</span><h2>Vapoare</h2><p>Scufundă flota adversarului.</p><div class="card-foot"><span>${state.battles.ships&&state.battles.ships.phase!=='finished'?'Partidă salvată':'Joacă în doi'}</span><b>→</b></div></div><div class="card-art ship-art" aria-hidden="true"><div class="ship-silhouette"><i></i><i></i><i></i></div><div class="waves"></div></div></button>
  </section>
  <section class="settings"><div class="settings-top"><div><h3>Jucători</h3><p>Numele folosite în partidele noi.</p></div><span class="small-tag">PE ACELAȘI TELEFON</span></div><div class="name-grid"><label>Jucătorul 1<input maxlength="20" data-player="0" value="${esc(state.players[0])}" placeholder="Patri"></label><label>Jucătorul 2<input maxlength="20" data-player="1" value="${esc(state.players[1])}" placeholder="Tu"></label></div></section>
  <footer class="footer"><span><i></i> Fără conturi. Progres local.</span><span>✦ Patri Plays</span></footer>`;
}
function loadMaze(){
 if(!state.maze)state.maze=newMazeGame(1);
 mazeBoard=createMaze(state.maze.level);save();
 view='maze';render();
}
function renderMaze(){
 const g=state.maze,b=mazeBoard;
 const painted=new Map(g.painted.map((cell,index)=>[cell,mazePaintColor(index)])), percent=Math.round(g.painted.length/b.total*100);
 const cells=b.walls.map((wall,i)=>`<div class="maze-cell${wall?' wall':painted.has(i)?' painted':''}"${painted.has(i)?` style="--paint:${painted.get(i)}"`:''}></div>`).join('');
 return topBar('Maze',true)+`<section class="game-heading"><div><div class="eyebrow">NIVEL ${g.level} · FOARTE DIFICIL</div><h1>${g.complete?'Bravo!':'Colorează tot'}</h1></div><div class="maze-meta"><strong id="maze-moves">${g.moves}</strong><span>mutări</span></div></section>
 <div class="progress-label"><span id="maze-paint-count">${g.painted.length} / ${b.total} celule</span><strong id="maze-progress-percent">${percent}%</strong></div><div class="progress"><div id="maze-progress-fill" style="width:${percent}%"></div></div>
 <div class="maze-board-wrap"><div id="maze-board" class="maze-board" style="--cols:${b.cols};--rows:${b.rows}" role="img" aria-label="Labirint ${b.cols} pe ${b.rows}, ${percent}% colorat">${cells}<div id="maze-player" class="maze-player" style="${mazePlayerVariables(b,g.position)}" aria-hidden="true"></div></div></div>
 ${g.complete?`<div class="result-banner"><div class="celebration">✦</div><div><h2>Nivel completat!</h2><p>Ai colorat toate celulele în ${g.moves} mutări.</p></div></div><button class="primary-btn full" data-action="maze-next">Următorul nivel →</button>`:`<div class="maze-controls"><div class="direction-pad"><span></span><button aria-label="Sus" data-action="maze-move" data-dir="0">↑</button><span></span><button aria-label="Stânga" data-action="maze-move" data-dir="3">←</button><span class="pad-center">◇</span><button aria-label="Dreapta" data-action="maze-move" data-dir="1">→</button><span></span><button aria-label="Jos" data-action="maze-move" data-dir="2">↓</button><span></span></div><div class="maze-tools"><button class="secondary-btn" data-action="maze-undo" ${!g.history.length?'disabled':''}>↶ Înapoi o mutare</button><button class="secondary-btn" data-action="maze-reset">↻ Reia nivelul</button></div></div><p class="hint">Glisează pe hartă sau folosește săgețile. Te oprești numai la zid.</p>`}
 <div class="small-note">Hartă ${b.cols} × ${b.rows} · ${b.stopCount} poziții de oprire</div>`;
}
function activeBattle(){return state.battles[battleMode];}
function openBattle(mode){battleMode=mode; if(!state.battles[mode])state.battles[mode]=newBattle(mode,[...state.players]);save();view='battle';render();}
function boardHTML(cells,opts={}){
 const labels='ABCDEFGHIJ';
 return `<div class="fleet-grid" aria-label="${opts.label||'Tablă de joc'}"><span></span>${Array.from({length:SIZE},(_,c)=>`<span class="coord">${c+1}</span>`).join('')}${Array.from({length:SIZE},(_,r)=>`<span class="coord">${labels[r]}</span>${Array.from({length:SIZE},(_,c)=>{let i=r*SIZE+c,v=cells[i]||{};return `<button class="fleet-cell ${v.cls||''}" data-cell="${i}" data-action="${opts.action||''}" ${v.disabled?'disabled':''} aria-label="${labels[r]}${c+1}${v.label?', '+v.label:''}">${v.text||''}</button>`;}).join('')}`).join('')}</div>`;
}
function handoff(b){
 return topBar(CONFIGS[b.mode].label,true)+`<section class="handoff"><div class="handoff-icon">↔</div><div class="eyebrow">PREDAREA TELEFONULUI</div><h1>${esc(b.players[b.nextPlayer])}</h1><p>Este rândul tău. Asigură-te că celălalt jucător nu vede ecranul.</p><button class="primary-btn full" data-action="handoff-continue">Sunt gata →</button><button class="text-btn" data-action="home">Înapoi la jocuri</button></section>`;
}
function renderSetup(b){
 const cfg=CONFIGS[b.mode], list=b.placements[b.setupPlayer], full=list.length===cfg.pieces.length;
 let cells=Array.from({length:100},()=>({})); 
 for(const p of list)for(const i of p.cells)cells[i]={cls:'placed'+(b.mode==='planes'&&i===p.anchor?' head':''),text:b.mode==='planes'&&i===p.anchor?'◆':'',label:'piesă amplasată'};
 let valid=false;
 if(b.selected!==null&&!full){
   const preview=pieceCells(b.mode,list.length,b.selected,b.rotation);
   valid=!!canPlace(b.mode,list,b.selected,b.rotation);
   if(preview)for(const i of preview)cells[i]={cls:(cells[i].cls||'')+' '+(valid?'preview':'invalid'),text:i===b.selected&&b.mode==='planes'?'◆':cells[i].text||'',label:valid?'previzualizare':'amplasare invalidă'};
   else cells[b.selected]={cls:'invalid',label:'amplasare invalidă'};
 }
 return topBar(cfg.label,true)+`<section class="game-heading"><div><div class="eyebrow">AMPLASARE SECRETĂ · ${b.setupPlayer+1}/2</div><h1>${esc(b.players[b.setupPlayer])}</h1></div><div class="maze-meta"><strong>${list.length}/${cfg.pieces.length}</strong><span>amplasate</span></div></section>
 <p class="game-instruction">${full?'Toate piesele sunt pregătite.':b.mode==='planes'?'Alege poziția cabinei și rotește avionul.':'Alege capătul navei și orientarea.'}</p>
 <div class="board-shell">${boardHTML(cells,{action:full?'':'select-placement',label:'Tabla ta secretă'})}</div>
 <div class="placement-bar"><div><div class="eyebrow">PIESA CURENTĂ</div><strong>${full?'Gata!':cfg.pieces[list.length].name+(b.mode==='ships'?' · '+cfg.pieces[list.length].length+' celule':'')}</strong></div><button class="secondary-btn compact" data-action="rotate" ${full?'disabled':''}>↻ Rotește</button></div>
 <div class="setup-actions"><button class="secondary-btn" data-action="undo-placement" ${!list.length?'disabled':''}>↶ Anulează</button><button class="secondary-btn" data-action="auto-place">Amplasare aleatorie</button></div>
 ${full?`<button class="primary-btn full" data-action="setup-ready">Gata, predă telefonul →</button>`:`<button class="primary-btn full" data-action="confirm-placement" ${!valid?'disabled':''}>Așază piesa</button>`}
 <p class="hint">Piesele nu se pot suprapune. ${b.mode==='planes'?'Cabina marcată cu ◆ este punctul vulnerabil.':'O navă este scufundată când toate celulele ei sunt lovite.'}</p>`;
}
function renderPlay(b){
 const cfg=CONFIGS[b.mode], opponent=1-b.turn, shots=b.shots[b.turn], destroyed=destroyedPieces(b.mode,b.placements[opponent],shots);
 const sunkCells=new Set(destroyed.flatMap(p=>p.cells));
 const cells=Array.from({length:100},(_,i)=>{
   const hit=shots[i], sunk=sunkCells.has(i);
   const disabled=!!b.pending||!!hit||sunk;
   if(sunk)return {cls:'sunk',text:hit==='head'?'◆':'×',label:'distrus',disabled};
   if(hit==='miss')return {cls:'miss',text:'·',label:'ratare',disabled};
   if(hit==='hit')return {cls:'hit',text:'×',label:'lovitură',disabled};
   return {disabled};
 });
 return topBar(cfg.label,true)+`<section class="game-heading"><div><div class="eyebrow">ATACĂ · TURA TA</div><h1>${esc(b.players[b.turn])}</h1></div><div class="maze-meta"><strong>${destroyed.length}/${cfg.pieces.length}</strong><span>${b.mode==='planes'?'doborâte':'scufundate'}</span></div></section>
 <p class="game-instruction">Tabla lui ${esc(b.players[opponent])} · Alege o celulă.</p>
 <div class="board-shell">${boardHTML(cells,{action:'fire',label:'Tabla de atac'})}</div>
 <div class="legend"><span><i class="legend-dot"></i> Ratare</span><span><i class="legend-hit"></i> Lovitură</span><span><i class="legend-sunk"></i> ${b.mode==='planes'?'Doborât':'Scufundat'}</span></div>
 ${b.pending?`<div class="shot-result ${b.pending.status==='miss'?'':'success'}"><strong>${esc(b.pending.message)}</strong></div><button class="primary-btn full" data-action="next-turn">Predă telefonul →</button>`:`<div class="turn-note">O singură lovitură pe tură.</div>`}
 <button class="text-btn" data-action="restart-battle">Începe altă partidă</button>`;
}
function renderFinished(b){
 return topBar(CONFIGS[b.mode].label,true)+`<section class="handoff"><div class="trophy">🏆</div><div class="eyebrow">VICTORIE</div><h1>${esc(b.players[b.winner])} câștigă!</h1><p>Toate ${b.mode==='planes'?'avioanele adverse au fost doborâte.':'vapoarele adverse au fost scufundate.'}</p><button class="primary-btn full" data-action="new-battle">Joacă din nou</button><button class="secondary-btn full" data-action="home">Toate jocurile</button></section>`;
}
function renderBattle(){const b=activeBattle();return b.phase==='setup'?renderSetup(b):b.phase==='handoff'?handoff(b):b.phase==='finished'?renderFinished(b):renderPlay(b);}
function render(){
 if(mazeAnimating)cancelMazeMotion();
 app.innerHTML=(view==='home'?mainHome():view==='maze'?renderMaze():renderBattle())+`<div id="toast" class="toast" role="status"></div>`;
 if(!storageOK)showToast('Stocarea locală nu este disponibilă.');
 if(view==='maze')bindSwipe();
}
function showToast(message){const el=document.querySelector('#toast');if(!el)return;el.textContent=message;el.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('visible'),2500);}
function moveMaze(dir){
 if(view!=='maze'||state.maze.complete)return;
 if(mazeAnimating){queuedMazeDir=dir;return;}
 const prev=state.maze, movement=slide(mazeBoard,prev.position,dir), next=mazeMove(prev,mazeBoard,dir);
 if(next===prev)return;
 next.history=next.history.slice(-35);
 state.maze=next;if(next.complete)state.mazeCompleted++;save();
 const board=document.querySelector('#maze-board'),player=document.querySelector('#maze-player');
 if(!board||!player||typeof requestAnimationFrame!=='function'||window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches){render();return;}
 const cellNodes=board.querySelectorAll('.maze-cell'),painted=new Set(prev.painted);
 const palette=new Map(next.painted.map((cell,index)=>[cell,mazePaintColor(index)]));
 const count=document.querySelector('#maze-paint-count'),progress=document.querySelector('#maze-progress-percent'),fill=document.querySelector('#maze-progress-fill'),moves=document.querySelector('#maze-moves');
 if(moves)moves.textContent=next.moves;
 const undo=document.querySelector('[data-action="maze-undo"]');if(undo)undo.disabled=false;
 const fromRow=Math.floor(prev.position/mazeBoard.cols),fromCol=prev.position%mazeBoard.cols;
 const toRow=Math.floor(next.position/mazeBoard.cols),toCol=next.position%mazeBoard.cols;
 const duration=Math.min(620,Math.max(145,100+movement.path.length*24));
 let started=null,traversed=0;
 const token=++mazeMotionToken;
 mazeAnimating=true;player.classList.add('sliding');
 function step(now){
   if(token!==mazeMotionToken||view!=='maze')return;
   if(started===null)started=now;
   const t=Math.min(1,(now-started)/duration);
   const easing=t*t*(3-2*t);
   const row=fromRow+(toRow-fromRow)*easing,col=fromCol+(toCol-fromCol)*easing;
   player.style.setProperty('--px',`${(col+.5)*100/mazeBoard.cols}%`);
   player.style.setProperty('--py',`${(row+.5)*100/mazeBoard.rows}%`);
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
   const pending=queuedMazeDir;queuedMazeDir=null;
   if(next.complete)render();
   else if(pending!==null)requestAnimationFrame(()=>moveMaze(pending));
 }
 requestAnimationFrame(step);
}
function bindSwipe(){
 const board=document.querySelector('#maze-board');let x,y;
 board.addEventListener('pointerdown',e=>{x=e.clientX;y=e.clientY;board.setPointerCapture?.(e.pointerId)});
 board.addEventListener('pointerup',e=>{if(x===undefined)return;const dx=e.clientX-x,dy=e.clientY-y;x=y=undefined;if(Math.max(Math.abs(dx),Math.abs(dy))<18)return;moveMaze(Math.abs(dx)>Math.abs(dy)?(dx>0?1:3):(dy>0?2:0));});
 board.addEventListener('pointercancel',()=>{x=y=undefined;});
}
function perform(action,el){
 if(action==='home'){view='home';render();window.scrollTo(0,0);return;}
 if(action==='open-maze'){loadMaze();window.scrollTo(0,0);return;}
 if(action==='open-planes'||action==='open-ships'){openBattle(action==='open-planes'?'planes':'ships');window.scrollTo(0,0);return;}
 if(action==='maze-move'){moveMaze(Number(el.dataset.dir));return;}
 if(action==='maze-undo'){state.maze=undoMaze(state.maze);save();render();return;}
 if(action==='maze-reset'){if(confirm('Reiei nivelul de la început?')){state.maze=newMazeGame(state.maze.level);save();render();}return;}
 if(action==='maze-next'){state.maze=newMazeGame(state.maze.level+1);mazeBoard=createMaze(state.maze.level);save();render();window.scrollTo(0,0);return;}
 const b=battleMode&&activeBattle();if(!b)return;
 if(action==='select-placement'){b.selected=Number(el.dataset.cell);}
 else if(action==='rotate'){b.rotation=(b.rotation+1)%CONFIGS[b.mode].rotations;}
 else if(action==='confirm-placement'){const result=place(b.mode,b.placements[b.setupPlayer],b.selected,b.rotation);if(!result)return;b.placements[b.setupPlayer]=result;b.selected=null;}
 else if(action==='undo-placement'){b.placements[b.setupPlayer].pop();b.selected=null;}
 else if(action==='auto-place'){b.placements[b.setupPlayer]=autoPlace(b.mode);b.selected=null;}
 else if(action==='setup-ready'){if(b.placements[b.setupPlayer].length!==CONFIGS[b.mode].pieces.length)return;b.phase='handoff';b.nextPlayer=b.setupPlayer===0?1:0;b.nextPhase=b.setupPlayer===0?'setup':'play';}
 else if(action==='handoff-continue'){b.phase=b.nextPhase;if(b.phase==='setup'){b.setupPlayer=b.nextPlayer;b.rotation=0;b.selected=null;}else{b.turn=b.nextPlayer;b.pending=null;}b.nextPhase=null;b.nextPlayer=null;}
 else if(action==='fire'){if(b.phase!=='play'||b.pending)return;const idx=Number(el.dataset.cell),result=shoot(b.mode,b.placements[1-b.turn],b.shots[b.turn],idx);if(!result)return;b.shots[b.turn]=result.shots;if(result.won){b.winner=b.turn;b.phase='finished';}else b.pending={message:result.message,status:result.status};}
 else if(action==='next-turn'){if(!b.pending)return;b.phase='handoff';b.nextPlayer=1-b.turn;b.nextPhase='play';}
 else if(action==='new-battle'||action==='restart-battle'){if(action==='restart-battle'&&!confirm('Începi o partidă nouă? Partida curentă va fi pierdută.'))return;state.battles[b.mode]=newBattle(b.mode,[...state.players]);}
 else return;
 save();render();
}
app.addEventListener('click',e=>{const el=e.target.closest('[data-action]');if(el&&!el.disabled&&el.dataset.action)perform(el.dataset.action,el)});
app.addEventListener('change',e=>{if(e.target.matches('[data-player]')){const i=Number(e.target.dataset.player);state.players[i]=e.target.value.trim()||['Patri','Tu'][i];save();e.target.value=state.players[i];}});
window.addEventListener('keydown',e=>{if(view==='maze'&&['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].includes(e.key)){e.preventDefault();moveMaze(['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].indexOf(e.key));}});
window.addEventListener('online',render);window.addEventListener('offline',render);
if('serviceWorker' in navigator){
 const alreadyControlled=!!navigator.serviceWorker.controller;
 let refreshing=false;
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(alreadyControlled&&!refreshing){refreshing=true;window.location.reload();}});
 window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').then(registration=>registration.update()).catch(()=>{}));
}
render();


