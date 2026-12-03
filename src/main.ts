/// <reference types="vite/client" />
import "./style.css";
import { hasMoves, moveBoard, spawnTile, type Direction } from "./games/2048/engine";
import { Chess, type Square } from "chess.js";
import { checkersGetMoves, checkersOwner, connectFourHasFour, nonogramSolved, reversiGetFlips } from "./games/rules";

import { games, type Game } from "./games/catalog";

type PlayerStats = { gamesPlayed:number; gamesWon:number; uniqueGames:string[]; winsByGame:Record<string,number> };
function loadStats():PlayerStats { try { return JSON.parse(localStorage.getItem('pa-stats')||'null') || {gamesPlayed:0,gamesWon:0,uniqueGames:[],winsByGame:{}}; } catch { return {gamesPlayed:0,gamesWon:0,uniqueGames:[],winsByGame:{}}; } }
const stats=loadStats(); let winRecorded=false;
let soundEnabled=localStorage.getItem('pa-sound')==='true';let audioContext:AudioContext|undefined;
function playTone(frequency:number,duration=0.08){if(!soundEnabled)return;const AudioContextClass=window.AudioContext;if(!AudioContextClass)return;audioContext??=new AudioContextClass();if(audioContext.state==='suspended')void audioContext.resume();const oscillator=audioContext.createOscillator(),gain=audioContext.createGain();oscillator.type='sine';oscillator.frequency.value=frequency;gain.gain.setValueAtTime(0.035,audioContext.currentTime);gain.gain.exponentialRampToValueAtTime(0.001,audioContext.currentTime+duration);oscillator.connect(gain);gain.connect(audioContext.destination);oscillator.start();oscillator.stop(audioContext.currentTime+duration);}
function saveStats(){localStorage.setItem('pa-stats',JSON.stringify(stats));}
function recordPlay(id:string){stats.gamesPlayed++;if(!stats.uniqueGames.includes(id))stats.uniqueGames.push(id);saveStats();}
function recordWin(id:string){if(winRecorded)return;winRecorded=true;stats.gamesWon++;stats.winsByGame[id]=(stats.winsByGame[id]||0)+1;saveStats();}
function statsPage(){const rows=stats.uniqueGames.map(id=>'<div><span>'+(games.find(g=>g.id===id)?.icon||'🎮')+' '+(games.find(g=>g.id===id)?.name||id)+'</span><b>'+(stats.winsByGame[id]||0)+' wins</b></div>').join('');return '<section class="dashboard-grid"><article class="stat-card"><span>GAMES PLAYED</span><strong>'+stats.gamesPlayed+'</strong></article><article class="stat-card"><span>GAMES WON</span><strong>'+stats.gamesWon+'</strong></article><article class="stat-card"><span>UNIQUE GAMES</span><strong>'+stats.uniqueGames.length+' / 21</strong></article></section><section class="game-panel"><p class="eyebrow">YOUR ACTIVITY</p><h2>Game history</h2><div class="history-list">'+(rows||'<p class="empty">Play a game and your local stats will appear here.</p>')+'</div><p class="notice">Statistics are stored only in this browser on this device.</p></section>';}
function settingsPage(){return '<section class="game-panel"><p class="eyebrow">LOCAL DATA</p><h2>Settings</h2><p class="notice">Pocket Arcade stores favorites, game history, and records in this browser. No account or cloud service is used.</p><div class="settings-row"><div><b>Reset local progress</b><p>Clear favorites, play history, achievements, and personal records on this device.</p></div><button id="clearData" class="secondary danger">Clear data</button></div><div class="settings-row"><div><b>Sound effects</b><p>Optional local sound effects for game actions.</p></div><button id="soundToggle" class="secondary">Sound: '+(soundEnabled?'On':'Off')+'</button></div><div class="settings-row"><div><b>Offline mode</b><p>After the app shell has been cached once, supported pages can open without a connection.</p></div><span class="status ready">PWA ENABLED</span></div></section>';}
function achievementsPage(){const list:[string,string,number,number][]=[['First Steps','Play your first game.',stats.gamesPlayed,1],['Game Hopper','Try five different games.',stats.uniqueGames.length,5],['Arcade Regular','Play ten games.',stats.gamesPlayed,10],['Winning Streak','Win five games.',stats.gamesWon,5],['Completionist','Try all 21 games.',stats.uniqueGames.length,21]];return '<section class="achievement-list">'+list.map(a=>{const done=a[2]>=a[3];return '<article class="achievement '+(done?'unlocked':'')+'"><span class="achievement-icon">'+(done?'🏆':'🔒')+'</span><div><h3>'+a[0]+'</h3><p>'+a[1]+'</p><div class="progress-track"><span style="width:'+Math.min(100,Number(a[2])/Number(a[3])*100)+'%"></span></div><small>'+Math.min(Number(a[2]),Number(a[3]))+' / '+a[3]+'</small></div><b>'+(done?'UNLOCKED':'LOCKED')+'</b></article>';}).join('')+'</section><p class="notice">Achievements are calculated locally from your play history.</p>';}
const app = document.querySelector<HTMLDivElement>("#app")!;
const state = { query: "", category: "All", view: "Home", active: "", favorites: new Set<string>(JSON.parse(localStorage.getItem("pa-favorites") ?? "[]") as string[]) };
const esc = (s: string) => s.replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));
function shell(content: string) {
  app.innerHTML = `<aside class="sidebar"><a class="brand" href="#"><span class="brand-mark">P</span><span>pocket<span class="muted">arcade</span></span></a><nav>${["Home","Games","Favorites","Achievements","Statistics","Settings"].map(v=>`<button class="nav-item ${state.view===v?"selected":""}" data-view="${v}"><span>${({Home:"⌂",Games:"▦",Favorites:"♡",Achievements:"✦",Statistics:"▥",Settings:"⚙"} as Record<string,string>)[v]}</span>${v}</button>`).join("")}</nav><div class="sidebar-foot"><span class="online-dot"></span> Offline-first by design</div></aside><main><header><div><p class="eyebrow">YOUR PERSONAL GAME ROOM</p><h1>${state.view==="Game"?esc(games.find(g=>g.id===state.active)?.name ?? "Game"):state.view}</h1></div><div class="header-pill">21 <span>GAMES</span></div></header>${content}</main>`;
  app.querySelectorAll<HTMLButtonElement>("[data-view]").forEach(b=>b.addEventListener("click",()=>{cleanupActiveGame();state.view=b.dataset.view!;state.active="";render()}));
}
function card(g: Game) { return `<article class="game-card"><div class="card-top"><span class="game-icon">${g.icon}</span><button class="fav ${state.favorites.has(g.id)?"on":""}" data-fav="${g.id}" aria-label="Toggle favorite">${state.favorites.has(g.id)?"♥":"♡"}</button></div><div class="card-copy"><span class="tag">${g.category}</span><h3>${g.name}</h3><p>${g.description}</p></div><div class="card-bottom"><span class="status ${g.status}">${g.status==="ready"?"PLAYABLE":"IN DEVELOPMENT"}</span><button class="play" data-play="${g.id}">${g.status==="ready"?"Play →":"Preview"}</button></div></article>`; }
function getDailyGame(){const pool=games.filter(g=>g.status==='ready');const day=Math.floor(Date.now()/86400000);return pool[day%pool.length];}
function library() {
  const visible=games.filter(g=>(state.category==="All"||g.category===state.category)&&(g.name+" "+g.description).toLowerCase().includes(state.query.toLowerCase())&&(state.view!=="Favorites"||state.favorites.has(g.id)));
  return `<section class="hero"><div><span class="hero-kicker">PRESS START</span><h2>Small games.<br><em>Big breaks.</em></h2><p>Take five, chase a high score, or get lost in a puzzle.</p><button class="primary" data-scroll>Explore all games <span>↘</span></button></div><div class="hero-art"><div class="orbit orbit-a"></div><div class="orbit orbit-b"></div><div class="hero-cube">✦</div><span class="float f1">2048</span><span class="float f2">♟</span><span class="float f3">✕</span></div></section><section class="daily-card"><div><p class="eyebrow">DAILY PICK</p><h3>Daily challenge · <span>${getDailyGame().name}</span></h3><p>A new featured game rotates every day. Your progress stays on this device.</p></div><button class="primary" data-daily>Play daily pick →</button></section><section class="library"><div class="section-head"><div><p class="eyebrow">THE COLLECTION</p><h2>Pick your game <span class="count">${visible.length.toString().padStart(2,"0")}</span></h2></div><input id="search" placeholder="⌕  Find a game..." value="${esc(state.query)}" /></div><div class="filters">${["All","Arcade","Puzzle","Strategy","Quick"].map(c=>`<button data-category="${c}" class="${state.category===c?"active":""}">${c}</button>`).join("")}</div><div class="grid">${visible.map(card).join("")||'<p class="empty">No games found. Try another search.</p>'}</div></section>`;
}
function gameView() {
 const g=games.find(x=>x.id===state.active);
 if(!g)return library();
 if(g.id==="2048") return render2048();
 if(g.id==="tic-tac-toe") return renderTicTacToe();
 if(g.id==="memory-match") return renderMemoryMatch();
 if(g.id==="lights-out") return renderLightsOut();
 if(g.id==="nim") return renderNim();
 if(g.id==="reaction-test") return renderReactionTest();
 if(g.id==="typing-sprint") return renderTypingSprint();
 if(g.id==="minesweeper") return renderMinesweeper();
 if(g.id==="connect-four") return renderConnectFour();
 if(g.id==="simon") return renderSimon();
 if(g.id==="sudoku") return renderSudoku();
 if(g.id==="maze-escape") return renderMaze();
 if(g.id==="reversi") return renderReversi();
 if(g.id==="checkers") return renderCheckers();
 if(g.id==="snake") return renderSnake();
 if(g.id==="chess") return renderChess();
 if(g.id==="blockfall") return renderBlockfall();
 if(g.id==="pong") return renderPong();
 if(g.id==="breakout") return renderBreakout();
 if(g.id==="sky-dodge") return renderSkyDodge();
 if(g.id==="nonogram") return renderNonogram();
 return `<section class="game-panel"><div class="game-placeholder"><span>${g.icon}</span><h2>${g.name}</h2><p>${g.description}</p><p class="notice">This game is in the implementation queue. The library is being built incrementally; it is not being presented as finished.</p><button class="primary" data-view="Games">Back to games</button></div></section>`;
}
let board:number[]=[];
let score2048=0;
function new2048(){board=Array(16).fill(0);score2048=0;board=spawnTile(spawnTile(board));}
function move2048(dir:string){const result=moveBoard(board,dir as Direction);if(result.changed){playTone(360+Math.min(result.score,700),0.07);board=spawnTile(result.board);score2048+=result.score;const best=Number(localStorage.getItem("pa-2048-best")||0);localStorage.setItem("pa-2048-best",String(Math.max(best,score2048)));draw2048();}}

function draw2048(){const el=document.querySelector("#board2048");if(el)el.innerHTML=board.map(v=>`<div class="tile t${v}">${v||""}</div>`).join("");const score=document.querySelector("#score2048");if(score)score.textContent=String(score2048);const best=document.querySelector("#best2048");if(best)best.textContent=localStorage.getItem("pa-2048-best")||"0";const over=document.querySelector("#over2048");if(over)over.textContent=hasMoves(board)?"":"No moves left — start a new game.";if(board.includes(2048))recordWin("2048");}
function render2048(){if(board.length!==16)new2048();return `<section class="game-panel"><div class="game-toolbar"><div><p class="eyebrow">PUZZLE · CLASSIC</p><h2>Join the numbers.</h2><p>Use your arrow keys or the buttons to slide tiles.</p></div><button class="secondary" id="reset2048">New game ↻</button></div><div class="scoreline">SCORE <b id="score2048">${score2048}</b> · BEST <b id="best2048">${localStorage.getItem("pa-2048-best")||"0"}</b></div><p id="over2048" class="notice"></p><div id="board2048" class="board2048">${board.map(v=>`<div class="tile t${v}">${v||""}</div>`).join("")}</div><div class="direction-pad"><button data-dir="up">↑</button><div><button data-dir="left">←</button><button data-dir="down">↓</button><button data-dir="right">→</button></div></div></section>`;}

let ticCells = Array<string>(9).fill("");
let ticTurn = "X";
let ticResult = "";
function resetTicTacToe(){ticCells=Array(9).fill("");ticTurn="X";ticResult="";}
function playTicTacToe(index:number){
 if(ticCells[index]||ticResult)return;
 ticCells[index]=ticTurn;playTone(520,0.06);
 const wins=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
 if(wins.some(line=>line.every(i=>ticCells[i]===ticTurn)))ticResult= `${ticTurn} wins!`;
 else if(ticCells.every(Boolean))ticResult="It's a draw.";
 else ticTurn=ticTurn==="X"?"O":"X";
 drawTicTacToe();
}
function drawTicTacToe(){
 const boardEl=document.querySelector("#ticBoard");
 if(boardEl)boardEl.innerHTML=ticCells.map((v,i)=>`<button class="tic-cell ${v.toLowerCase()}" data-tic="${i}" aria-label="Cell ${i+1}">${v}</button>`).join("");
 const label=document.querySelector("#ticStatus");if(label)label.textContent=ticResult||`Player ${ticTurn}'s turn`;
}
function renderTicTacToe(){
 return `<section class="game-panel"><div class="game-toolbar"><div><p class="eyebrow">STRATEGY · TWO PLAYERS</p><h2>Three in a row.</h2><p>Take turns on the same device. First to connect three wins.</p></div><button class="secondary" id="ticReset">New round ↻</button></div><p id="ticStatus" class="game-status">${ticResult||`Player ${ticTurn}'s turn`}</p><div id="ticBoard" class="tic-board">${ticCells.map((v,i)=>`<button class="tic-cell ${v.toLowerCase()}" data-tic="${i}" aria-label="Cell ${i+1}">${v}</button>`).join("")}</div></section>`;
}
const memorySymbols=["🍉","🚀","🎧","🌙","🍀","🧊","🦊","🎮"];
let memoryDeck:string[]=[];
let memoryOpen:number[]=[];
let memoryMatched:number[]=[];
let memoryMoves=0;
let memoryLocked=false;
let memoryTimer:number|undefined;
function resetMemory(){
 if(memoryTimer)window.clearTimeout(memoryTimer);
 memoryDeck=[...memorySymbols,...memorySymbols].sort(()=>Math.random()-.5);
 memoryOpen=[];memoryMatched=[];memoryMoves=0;memoryLocked=false;
}
function memoryPick(index:number){
 if(memoryLocked||memoryMatched.includes(index)||memoryOpen.includes(index))return;
 memoryOpen.push(index);playTone(430,0.05);
 if(memoryOpen.length===2){
  memoryMoves++;
  if(memoryDeck[memoryOpen[0]]===memoryDeck[memoryOpen[1]]){playTone(760,0.1);
   memoryMatched.push(...memoryOpen);memoryOpen=[];
  }else{
   memoryLocked=true;
   memoryTimer=window.setTimeout(()=>{memoryOpen=[];memoryLocked=false;drawMemory()},750);
  }
 }
 drawMemory();
}
function drawMemory(){
 const el=document.querySelector("#memoryBoard");
 if(el)el.innerHTML=memoryDeck.map((symbol,i)=>`<button class="memory-card ${memoryMatched.includes(i)?"matched":""}" data-memory="${i}">${memoryOpen.includes(i)||memoryMatched.includes(i)?symbol:"?"}</button>`).join("");
 const moves=document.querySelector("#memoryMoves");if(moves)moves.textContent=String(memoryMoves);
 const status=document.querySelector("#memoryStatus");if(status)status.textContent=memoryMatched.length===memoryDeck.length?"All pairs found! 🎉":"Find all eight pairs.";if(memoryDeck.length&&memoryMatched.length===memoryDeck.length)recordWin("memory-match");
}
function renderMemoryMatch(){
 if(memoryDeck.length===0)resetMemory();
 return `<section class="game-panel"><div class="game-toolbar"><div><p class="eyebrow">PUZZLE · MEMORY</p><h2>Find the matching pairs.</h2><p>Flip two cards per turn. Match all eight pairs.</p></div><button class="secondary" id="memoryReset">Shuffle ↻</button></div><div class="scoreline">MOVES <b id="memoryMoves">${memoryMoves}</b></div><p id="memoryStatus" class="game-status">${memoryMatched.length===memoryDeck.length?"All pairs found! 🎉":"Find all eight pairs."}</p><div id="memoryBoard" class="memory-board">${memoryDeck.map((symbol,i)=>`<button class="memory-card ${memoryMatched.includes(i)?"matched":""}" data-memory="${i}">${memoryOpen.includes(i)||memoryMatched.includes(i)?symbol:"?"}</button>`).join("")}</div></section>`;
}


let lightsBoard:boolean[]=[];
let lightsMoves=0;
function resetLights(){
 lightsBoard=Array(25).fill(false);lightsMoves=0;
 for(let i=0;i<14;i++){const index=Math.floor(Math.random()*25);toggleLight(index,false);}
 lightsMoves=0;
}
function toggleLight(index:number,count=true){
 const row=Math.floor(index/5),col=index%5;
 [index,row>0?index-5:-1,row<4?index+5:-1,col>0?index-1:-1,col<4?index+1:-1].filter(i=>i>=0).forEach(i=>lightsBoard[i]=!lightsBoard[i]);
 if(count){lightsMoves++;playTone(390,0.06);}
}
function drawLights(){
 const el=document.querySelector("#lightsBoard");
 if(el)el.innerHTML=lightsBoard.map((on,i)=>`<button class="light-cell ${on?"on":""}" data-light="${i}" aria-label="Light ${i+1}"></button>`).join("");
 const moves=document.querySelector("#lightsMoves");if(moves)moves.textContent=String(lightsMoves);
 const status=document.querySelector("#lightsStatus");if(status)status.textContent=lightsBoard.every(v=>!v)?"All lights out! You win.":"Turn every light off.";if(lightsBoard.length&&lightsBoard.every(v=>!v))recordWin("lights-out");
}
function renderLightsOut(){
 if(lightsBoard.length!==25)resetLights();
 return `<section class="game-panel"><div class="game-toolbar"><div><p class="eyebrow">PUZZLE · LOGIC</p><h2>Lights Out.</h2><p>Each press toggles a light and its four neighbors.</p></div><button class="secondary" id="lightsReset">New puzzle ↻</button></div><div class="scoreline">MOVES <b id="lightsMoves">${lightsMoves}</b></div><p id="lightsStatus" class="game-status">${lightsBoard.every(v=>!v)?"All lights out! You win.":"Turn every light off."}</p><div id="lightsBoard" class="lights-grid">${lightsBoard.map((on,i)=>`<button class="light-cell ${on?"on":""}" data-light="${i}" aria-label="Light ${i+1}"></button>`).join("")}</div></section>`;
}
let nimRemaining=21;
let nimTurn=1;
let nimWinner=0;
function resetNim(){nimRemaining=21;nimTurn=1;nimWinner=0;}
function takeNim(amount:number){
 if(nimWinner||amount<1||amount>3||amount>nimRemaining)return;
 nimRemaining-=amount;playTone(570,0.07);
 if(nimRemaining===0)nimWinner=nimTurn;
 else nimTurn=nimTurn===1?2:1;
 drawNim();
}
function drawNim(){
 const pile=document.querySelector("#nimPile");if(pile)pile.innerHTML=Array.from({length:nimRemaining},(_,i)=>`<span class="nim-token" style="--i:${i%7}"></span>`).join("");
 const status=document.querySelector("#nimStatus");if(status)status.textContent=nimWinner?`Player ${nimWinner} takes the last counter and wins!`:`Player ${nimTurn}'s turn · ${nimRemaining} remaining`;if(nimWinner)recordWin("nim");
 app.querySelectorAll<HTMLButtonElement>("[data-take]").forEach(b=>b.disabled=!!nimWinner||Number(b.dataset.take)>nimRemaining);
}
function renderNim(){
 return `<section class="game-panel"><div class="game-toolbar"><div><p class="eyebrow">STRATEGY · TWO PLAYERS</p><h2>Take the last one.</h2><p>Start with 21 counters. Take 1, 2, or 3 each turn. Taking the final counter wins.</p></div><button class="secondary" id="nimReset">Restart ↻</button></div><p id="nimStatus" class="game-status">Player ${nimTurn}'s turn · ${nimRemaining} remaining</p><div id="nimPile" class="nim-pile">${Array.from({length:nimRemaining},(_,i)=>`<span class="nim-token" style="--i:${i%7}"></span>`).join("")}</div><div class="nim-actions">${[1,2,3].map(n=>`<button class="secondary" data-take="${n}" ${n>nimRemaining?"disabled":""}>Take ${n}</button>`).join("")}</div></section>`;
}
let reactionState:"idle"|"waiting"|"ready"|"done"="idle";
let reactionStarted=0;
let reactionTimeout:number|undefined;
let reactionValue=0;
function startReaction(){
 if(reactionTimeout)window.clearTimeout(reactionTimeout);
 reactionState="waiting";reactionValue=0;drawReaction();
 reactionTimeout=window.setTimeout(()=>{reactionState="ready";reactionStarted=performance.now();drawReaction()},1000+Math.random()*3000);
}
function hitReaction(){
 if(reactionState==="waiting"){if(reactionTimeout)window.clearTimeout(reactionTimeout);reactionState="done";reactionValue=-1;}
 else if(reactionState==="ready"){reactionValue=Math.round(performance.now()-reactionStarted);playTone(900,0.1);reactionState="done";}
 drawReaction();
}
function drawReaction(){
 const status=document.querySelector("#reactionStatus");if(status)status.textContent=reactionState==="waiting"?"Wait for green…":reactionState==="ready"?"CLICK NOW!":reactionState==="done"?(reactionValue<0?"Too early! Try again.":`Your reaction time: ${reactionValue} ms`):"Press start, then wait for the color change.";
 const button=document.querySelector<HTMLButtonElement>("#reactionButton");if(button){button.className=`reaction-button ${reactionState}`;button.textContent=reactionState==="waiting"?"WAIT":reactionState==="ready"?"CLICK!":reactionState==="done"?"TRY AGAIN":"START TEST";}
}
function renderReactionTest(){
 return `<section class="game-panel"><div class="game-placeholder"><span>⚡</span><p class="eyebrow">QUICK · REFLEX</p><h2>Reaction Test</h2><p id="reactionStatus" class="game-status">Press start, then wait for the color change.</p><button id="reactionButton" class="reaction-button">START TEST</button></div></section>`;
}
const typingWords=["arcade","pixel","orbit","comet","puzzle","rocket","neon","keyboard","offline","victory","console","planet","signal","wizard","matrix","forest"];
let typingWord=typingWords[Math.floor(Math.random()*typingWords.length)];
let typingScore=0,typingTime=30,typingActive=false,typingInterval:number|undefined;
function startTyping(){
 if(typingInterval)window.clearInterval(typingInterval);
 typingScore=0;typingTime=30;typingActive=true;nextTypingWord();drawTyping();
 typingInterval=window.setInterval(()=>{typingTime--;drawTyping();if(typingTime<=0){typingActive=false;if(typingInterval)window.clearInterval(typingInterval);drawTyping();}},1000);
}
function nextTypingWord(){typingWord=typingWords[Math.floor(Math.random()*typingWords.length)];}
function submitTyping(value:string){
 if(!typingActive||value.trim().toLowerCase()!==typingWord)return;
 typingScore++;playTone(700,0.05);nextTypingWord();drawTyping();
 const input=document.querySelector<HTMLInputElement>("#typingInput");if(input){input.value="";input.focus();}
}
function drawTyping(){
 const word=document.querySelector("#typingWord");if(word)word.textContent=typingActive?typingWord:"Ready?";
 const score=document.querySelector("#typingScore");if(score)score.textContent=String(typingScore);
 const time=document.querySelector("#typingTime");if(time)time.textContent=String(typingTime);
 const input=document.querySelector<HTMLInputElement>("#typingInput");if(input)input.disabled=!typingActive;
 const status=document.querySelector("#typingStatus");if(status)status.textContent=typingActive?"Type each word and press Enter.":typingTime===0?"Time's up! Start again for another round.":"You have 30 seconds. How many words can you type?";
}
function renderTypingSprint(){
 return `<section class="game-panel"><div class="game-toolbar"><div><p class="eyebrow">QUICK · WORDS</p><h2>Typing Sprint.</h2><p>Type as many words as you can in 30 seconds.</p></div><button class="secondary" id="typingStart">Start / Restart ↻</button></div><div class="typing-stats"><span>TIME <b id="typingTime">${typingTime}</b></span><span>WORDS <b id="typingScore">${typingScore}</b></span></div><div id="typingWord" class="typing-word">Ready?</div><input id="typingInput" class="typing-input" placeholder="Type the word here..." disabled autocomplete="off" /><p id="typingStatus" class="game-status">You have 30 seconds. How many words can you type?</p></section>`;
}

const MINE_SIZE=8,MINE_TOTAL=10;
let mineCells:number[]=[];let mineRevealed=new Set<number>();let mineFlags=new Set<number>();let mineStarted=false;let mineFlagMode=false;let mineOver=false;let mineWon=false;
function resetMines(){winRecorded=false;mineFlagMode=false;mineCells=Array(MINE_SIZE*MINE_SIZE).fill(0);mineRevealed=new Set();mineFlags=new Set();mineStarted=false;mineOver=false;mineWon=false;}
function setupMines(safe:number){const candidates=mineCells.map((_,i)=>i).filter(i=>i!==safe);for(let n=0;n<MINE_TOTAL;n++){const pick=Math.floor(Math.random()*candidates.length);mineCells[candidates.splice(pick,1)[0]]=-1;}for(let i=0;i<mineCells.length;i++){if(mineCells[i]===-1)continue;const r=Math.floor(i/MINE_SIZE),c=i%MINE_SIZE;let count=0;for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){const rr=r+y,cc=c+x;if(rr>=0&&rr<MINE_SIZE&&cc>=0&&cc<MINE_SIZE&&mineCells[rr*MINE_SIZE+cc]===-1)count++;}mineCells[i]=count;}}
function revealMine(i:number){if(mineOver||mineFlags.has(i)||mineRevealed.has(i))return;if(!mineStarted){setupMines(i);mineStarted=true;}if(mineCells[i]===-1){mineOver=true;}else{const queue=[i];while(queue.length){const at=queue.pop()!;if(mineRevealed.has(at)||mineFlags.has(at)||mineCells[at]===-1)continue;mineRevealed.add(at);if(mineCells[at]===0){const r=Math.floor(at/MINE_SIZE),c=at%MINE_SIZE;for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){const rr=r+y,cc=c+x,ni=rr*MINE_SIZE+cc;if(rr>=0&&rr<MINE_SIZE&&cc>=0&&cc<MINE_SIZE&&!mineRevealed.has(ni))queue.push(ni);}}}}if(mineRevealed.size===MINE_SIZE*MINE_SIZE-MINE_TOTAL){mineWon=true;mineOver=true;recordWin('minesweeper');}drawMines();}
function toggleMineFlag(i:number){if(mineOver||mineRevealed.has(i))return;mineFlags.has(i)?mineFlags.delete(i):mineFlags.add(i);drawMines();}
function drawMines(){const el=document.querySelector('#mineBoard');if(el)el.innerHTML=mineCells.map((v,i)=>{const shown=mineRevealed.has(i)||mineOver&&v===-1;return '<button class="mine-cell '+(mineRevealed.has(i)?'revealed':'')+(mineOver&&v===-1?' mine-hit':'')+'" data-mine="'+i+'">'+(shown?(v===-1?'✹':v||''):(mineFlags.has(i)?'⚑':''))+'</button>';}).join('');const flagButton=document.querySelector<HTMLButtonElement>('#mineFlagToggle');if(flagButton)flagButton.textContent='Flag mode: '+(mineFlagMode?'On':'Off');const status=document.querySelector('#mineStatus');if(status)status.textContent=mineWon?'Board cleared! You win.':mineOver?'Mine found. Start a new board.':'Flags: '+mineFlags.size+' / '+MINE_TOTAL+' · Reveal every safe tile.';}
function renderMinesweeper(){if(mineCells.length===0)resetMines();return '<section class="game-panel"><div class="game-toolbar"><div><p class="eyebrow">PUZZLE · MINES</p><h2>Minesweeper.</h2><p>Left-click to reveal. Right-click to place a flag. First click is always safe.</p></div><div class="nim-actions"><button class="secondary" id="mineFlagToggle">Flag mode: Off</button><button class="secondary" id="mineReset">New board ↻</button></div></div><p id="mineStatus" class="game-status">Flags: 0 / 10 · Reveal every safe tile.</p><div id="mineBoard" class="mine-board">'+mineCells.map((_,i)=>'<button class="mine-cell" data-mine="'+i+'"></button>').join('')+'</div></section>';}
let connectBoard=Array<number>(42).fill(0);let connectTurn=1;let connectWinner=0;
function resetConnect(){winRecorded=false;connectBoard=Array(42).fill(0);connectTurn=1;connectWinner=0;}
function connectWin(index:number,player:number){return connectFourHasFour(connectBoard,index,player);}
function dropConnect(col:number){if(connectWinner)return;for(let row=5;row>=0;row--){const i=row*7+col;if(connectBoard[i]===0){connectBoard[i]=connectTurn;playTone(480,0.06);if(connectWin(i,connectTurn))connectWinner=connectTurn;else if(connectBoard.every(Boolean))connectWinner=3;if(connectWinner===1||connectWinner===2)recordWin('connect-four');else if(!connectWinner)connectTurn=connectTurn===1?2:1;drawConnect();return;}}}
function drawConnect(){const el=document.querySelector('#connectBoard');if(el)el.innerHTML=connectBoard.map((v,i)=>'<button class="connect-cell '+(v===1?'red':v===2?'yellow':'')+'" data-connect="'+(i%7)+'" aria-label="Column '+(i%7+1)+'"></button>').join('');const status=document.querySelector('#connectStatus');if(status)status.textContent=connectWinner===3?'Draw game.':connectWinner?'Player '+connectWinner+' wins!':'Player '+connectTurn+' — choose a column.';}
function renderConnectFour(){return '<section class="game-panel"><div class="game-toolbar"><div><p class="eyebrow">STRATEGY · TWO PLAYERS</p><h2>Connect Four.</h2><p>Drop pieces into a column. Connect four horizontally, vertically, or diagonally.</p></div><button class="secondary" id="connectReset">New game ↻</button></div><p id="connectStatus" class="game-status">Player 1 — choose a column.</p><div id="connectBoard" class="connect-board">'+connectBoard.map((v,i)=>'<button class="connect-cell '+(v===1?'red':v===2?'yellow':'')+'" data-connect="'+(i%7)+'" aria-label="Column '+(i%7+1)+'"></button>').join('')+'</div></section>';}
const simonColors=['red','blue','green','gold'];let simonSequence:number[]=[];let simonInput:number[]=[];let simonLocked=false;let simonFlash=-1;let simonTimer:number|undefined;
function resetSimon(){winRecorded=false;if(simonTimer)clearTimeout(simonTimer);simonSequence=[];simonInput=[];simonLocked=false;simonFlash=-1;nextSimon();}
function nextSimon(){simonSequence.push(Math.floor(Math.random()*4));simonInput=[];playSimonSequence();}
function playSimonSequence(){simonLocked=true;let i=0;const step=()=>{if(i>=simonSequence.length){simonFlash=-1;simonLocked=false;drawSimon();return;}simonFlash=simonSequence[i++];drawSimon();simonTimer=window.setTimeout(()=>{simonFlash=-1;drawSimon();simonTimer=window.setTimeout(step,180);},420);};simonTimer=window.setTimeout(step,300);}
function pressSimon(n:number){if(simonLocked)return;simonInput.push(n);playTone([330,410,510,660][n],0.09);simonFlash=n;drawSimon();window.setTimeout(()=>{simonFlash=-1;drawSimon();},180);if(simonInput[simonInput.length-1]!==simonSequence[simonInput.length-1]){simonSequence=[];simonInput=[];simonLocked=true;const status=document.querySelector('#simonStatus');if(status)status.textContent='Not quite. Restarting sequence…';simonTimer=window.setTimeout(nextSimon,800);return;}if(simonInput.length===simonSequence.length){if(simonSequence.length>=10){recordWin('simon');const status=document.querySelector('#simonStatus');if(status)status.textContent='Ten rounds complete. Perfect memory!';simonLocked=true;}else{const status=document.querySelector('#simonStatus');if(status)status.textContent='Correct! Watch the next sequence.';simonTimer=window.setTimeout(nextSimon,650);}}}
function drawSimon(){const el=document.querySelector('#simonPads');if(el)el.querySelectorAll<HTMLButtonElement>('[data-simon]').forEach(b=>b.classList.toggle('lit',Number(b.dataset.simon)===simonFlash));const round=document.querySelector('#simonRound');if(round)round.textContent=String(simonSequence.length);}
function renderSimon(){if(simonSequence.length===0)resetSimon();return '<section class="game-panel"><div class="game-toolbar"><div><p class="eyebrow">QUICK · MEMORY</p><h2>Simon.</h2><p>Watch the pattern, then repeat it. Reach ten rounds to win.</p></div><button class="secondary" id="simonReset">Restart ↻</button></div><div class="scoreline">ROUND <b id="simonRound">'+simonSequence.length+'</b></div><p id="simonStatus" class="game-status">Watch the sequence.</p><div id="simonPads" class="simon-pads">'+simonColors.map((c,i)=>'<button class="simon-pad '+c+'" data-simon="'+i+'" aria-label="'+c+'"></button>').join('')+'</div></section>';}
const sudokuSolution='534678912672195348198342567859761423426853791713924856961537284287419635345286179'.split('').map(Number);
const sudokuGivens=sudokuSolution.map((v,i)=>((Math.floor(i/9)*7+i%9*3)%5===0)?0:v);let sudokuValues=[...sudokuGivens];
function checkSudoku(){const status=document.querySelector('#sudokuStatus');const complete=sudokuValues.every((v,i)=>v===sudokuSolution[i]);if(status)status.textContent=complete?'Puzzle solved! Excellent work.':'Not solved yet — check the highlighted entries.';if(complete)recordWin('sudoku');}
function renderSudoku(){return '<section class="game-panel"><div class="game-toolbar"><div><p class="eyebrow">PUZZLE · NUMBERS</p><h2>Sudoku.</h2><p>Fill each row, column, and 3×3 box with 1–9. Enter numbers in the empty cells.</p></div><button class="secondary" id="sudokuReset">Reset ↻</button></div><div id="sudokuBoard" class="sudoku-board">'+sudokuValues.map((v,i)=>'<input class="sudoku-cell '+(sudokuGivens[i]?'given':'')+'" data-sudoku="'+i+'" value="'+(v||'')+'" maxlength="1" inputmode="numeric" '+(sudokuGivens[i]?'disabled':'')+' />').join('')+'</div><div class="nim-actions"><button class="primary" id="sudokuCheck">Check puzzle</button></div><p id="sudokuStatus" class="game-status">Complete the grid to win.</p></section>';}
const mazeRows=['111111111','100000001','101110101','100010001','111010101','100000101','101110101','100000001','111111111'];let mazePlayer=10;let mazeWon=false;
function moveMaze(dr:number,dc:number){if(mazeWon)return;const row=Math.floor(mazePlayer/9),col=mazePlayer%9,nr=row+dr,nc=col+dc;if(nr<0||nr>=9||nc<0||nc>=9||mazeRows[nr][nc]==='1')return;mazePlayer=nr*9+nc;if(mazePlayer===7*9+7){mazeWon=true;recordWin('maze-escape');}drawMaze();}
function drawMaze(){const el=document.querySelector('#mazeBoard');if(el)el.innerHTML=mazeRows.map((row,r)=>row.split('').map((v,c)=>{const i=r*9+c;return '<div class="maze-cell '+(v==='1'?'wall':'')+(i===mazePlayer?' player':'')+(i===70?' goal':'')+'">'+(i===mazePlayer?'●':i===70?'★':'')+'</div>';}).join('')).join('');const status=document.querySelector('#mazeStatus');if(status)status.textContent=mazeWon?'You escaped the maze!':'Use arrow keys or WASD to reach the star.';}
function renderMaze(){return '<section class="game-panel"><div class="game-toolbar"><div><p class="eyebrow">PUZZLE · NAVIGATION</p><h2>Maze Escape.</h2><p>Find the star. Use arrow keys or WASD.</p></div><button class="secondary" id="mazeReset">Restart ↻</button></div><p id="mazeStatus" class="game-status">Use arrow keys or WASD to reach the star.</p><div id="mazeBoard" class="maze-board">'+mazeRows.join('').split('').map((v,i)=>'<div class="maze-cell '+(v==='1'?'wall':'')+(i===mazePlayer?' player':'')+(i===70?' goal':'')+'">'+(i===mazePlayer?'●':i===70?'★':'')+'</div>').join('')+'</div><div class="direction-pad"><button data-maze-dir="up">↑</button><div><button data-maze-dir="left">←</button><button data-maze-dir="down">↓</button><button data-maze-dir="right">→</button></div></div></section>';}
let reversiBoard=Array<number>(64).fill(0);let reversiTurn=1;let reversiEnded=false;
function resetReversi(){reversiBoard=Array(64).fill(0);reversiBoard[27]=2;reversiBoard[28]=1;reversiBoard[35]=1;reversiBoard[36]=2;reversiTurn=1;reversiEnded=false;}
function reversiFlips(index:number,player:number){return reversiGetFlips(reversiBoard,index,player);}
function reversiMoves(player:number){return reversiBoard.map((v,i)=>v===0&&reversiFlips(i,player).length?i:-1).filter(i=>i>=0);}
function playReversi(i:number){if(reversiEnded)return;const flips=reversiFlips(i,reversiTurn);if(!flips.length)return;reversiBoard[i]=reversiTurn;playTone(520,0.06);flips.forEach(x=>reversiBoard[x]=reversiTurn);let next=3-reversiTurn;if(!reversiMoves(next).length){if(!reversiMoves(reversiTurn).length){reversiEnded=true;const a=reversiBoard.filter(x=>x===1).length,b=reversiBoard.filter(x=>x===2).length;if(a!==b)recordWin('reversi');}else next=reversiTurn;}reversiTurn=next;drawReversi();}
function drawReversi(){const legal=new Set(reversiMoves(reversiTurn));const el=document.querySelector('#reversiBoard');if(el)el.innerHTML=reversiBoard.map((v,i)=>'<button class="reversi-cell" data-reversi="'+i+'">'+(v?'<span class="disc p'+v+'"></span>':legal.has(i)?'<span class="legal-dot"></span>':'')+'</button>').join('');const a=reversiBoard.filter(x=>x===1).length,b=reversiBoard.filter(x=>x===2).length;const status=document.querySelector('#reversiStatus');if(status)status.textContent=reversiEnded?'Game over · Black '+a+' — White '+b: 'Black '+a+' — White '+b+' · '+(reversiTurn===1?'Black':'White')+' to move';}
function renderReversi(){if(!reversiBoard.some(Boolean))resetReversi();const legal=new Set(reversiMoves(reversiTurn));return '<section class="game-panel"><div class="game-toolbar"><div><p class="eyebrow">STRATEGY · TWO PLAYERS</p><h2>Reversi.</h2><p>Place a disc to trap and flip your opponent between your discs.</p></div><button class="secondary" id="reversiReset">New game ↻</button></div><p id="reversiStatus" class="game-status">Black to move.</p><div id="reversiBoard" class="reversi-board">'+reversiBoard.map((v,i)=>'<button class="reversi-cell" data-reversi="'+i+'">'+(v?'<span class="disc p'+v+'"></span>':legal.has(i)?'<span class="legal-dot"></span>':'')+'</button>').join('')+'</div></section>';}
let checkersBoard=Array<number>(64).fill(0);let checkersTurn=1;let checkersSelected=-1;let checkersEnded=0;
function resetCheckers(){checkersBoard=Array(64).fill(0);for(let r=0;r<3;r++)for(let c=0;c<8;c++)if((r+c)%2===1)checkersBoard[r*8+c]=2;for(let r=5;r<8;r++)for(let c=0;c<8;c++)if((r+c)%2===1)checkersBoard[r*8+c]=1;checkersTurn=1;checkersSelected=-1;checkersEnded=0;}
function checkOwner(v:number){return checkersOwner(v);}
function checkMoves(index:number){return checkersGetMoves(checkersBoard,index);}
function allCheckCaptures(){return checkersBoard.flatMap((v,i)=>v&&checkOwner(v)===checkersTurn?checkMoves(i).filter(m=>m.capture>=0).map(m=>({from:i,...m})):[]);}
function clickCheckers(i:number){if(checkersEnded)return;const code=checkersBoard[i];if(checkersSelected<0){if(code&&checkOwner(code)===checkersTurn){checkersSelected=i;drawCheckers();}return;}const legal=checkMoves(checkersSelected),captures=allCheckCaptures();const move=legal.find(m=>m.to===i&&(!captures.length||m.capture>=0));if(move){const piece=checkersBoard[checkersSelected];checkersBoard[i]=piece;checkersBoard[checkersSelected]=0;if(move.capture>=0)checkersBoard[move.capture]=0;if((checkersTurn===1&&Math.floor(i/8)===0)||(checkersTurn===2&&Math.floor(i/8)===7))checkersBoard[i]=checkersTurn===1?3:4;const opponent=3-checkersTurn;const opponentPieces=checkersBoard.filter(v=>v&&checkOwner(v)===opponent).length;if(!opponentPieces){checkersEnded=checkersTurn;checkersSelected=-1;recordWin('checkers');}else if(move.capture>=0&&checkMoves(i).some(m=>m.capture>=0)){checkersSelected=i;}else{checkersTurn=opponent;checkersSelected=-1;if(!checkersBoard.some((v,j)=>v&&checkOwner(v)===checkersTurn&&checkMoves(j).length)){checkersEnded=opponent===1?2:1;recordWin('checkers');}}}else if(code&&checkOwner(code)===checkersTurn&&!checkMoves(checkersSelected).some(m=>m.capture>=0))checkersSelected=i;else if(!checkMoves(checkersSelected).some(m=>m.capture>=0))checkersSelected=-1;drawCheckers();}
function drawCheckers(){const legal=checkersSelected>=0?new Set(checkMoves(checkersSelected).filter(m=>!allCheckCaptures().length||m.capture>=0).map(m=>m.to)):new Set<number>();const el=document.querySelector('#checkersBoard');if(el)el.innerHTML=checkersBoard.map((v,i)=>'<button class="checker-cell '+((Math.floor(i/8)+i%8)%2?'dark':'light')+(checkersSelected===i?' selected':'')+(legal.has(i)?' target':'')+'" data-checker="'+i+'">'+(v?'<span class="checker-piece p'+(checkOwner(v)===1?1:2)+(v>=3?' king':'')+'">'+(v>=3?'♛':'')+'</span>':'')+'</button>').join('');const status=document.querySelector('#checkersStatus');if(status)status.textContent=checkersEnded?'Player '+checkersEnded+' wins!': 'Player '+checkersTurn+' to move'+(allCheckCaptures().length?' · capture required':'');}
function renderCheckers(){if(!checkersBoard.some(Boolean))resetCheckers();return '<section class="game-panel"><div class="game-toolbar"><div><p class="eyebrow">STRATEGY · TWO PLAYERS</p><h2>Checkers.</h2><p>Move diagonally, jump opponents to capture, and reach the far edge to become a king.</p></div><button class="secondary" id="checkersReset">New game ↻</button></div><p id="checkersStatus" class="game-status">Player 1 to move.</p><div id="checkersBoard" class="checkers-board">'+checkersBoard.map((v,i)=>'<button class="checker-cell '+((Math.floor(i/8)+i%8)%2?'dark':'light')+'" data-checker="'+i+'">'+(v?'<span class="checker-piece p'+(checkOwner(v)===1?1:2)+(v>=3?' king':'')+'">'+(v>=3?'♛':'')+'</span>':'')+'</button>').join('')+'</div></section>';}
let snakeBody=[65,64,63];let snakeFood=67;let snakeDirection=1;let snakeNextDirection=1;let snakeScore=0;let snakeStarted=false;let snakeOver=false;let snakeTimer:number|undefined;
function placeSnakeFood(){const free=Array.from({length:144},(_,i)=>i).filter(i=>!snakeBody.includes(i));snakeFood=free[Math.floor(Math.random()*free.length)]??-1;}
function resetSnake(){winRecorded=false;if(snakeTimer)clearInterval(snakeTimer);snakeBody=[65,64,63];snakeFood=67;snakeDirection=1;snakeNextDirection=1;snakeScore=0;snakeStarted=false;snakeOver=false;}
function startSnake(){resetSnake();snakeStarted=true;drawSnake();snakeTimer=window.setInterval(tickSnake,145);}
function tickSnake(){if(!snakeStarted||snakeOver)return;snakeDirection=snakeNextDirection;const head=snakeBody[0],col=head%12,delta=snakeDirection===0?-12:snakeDirection===1?1:snakeDirection===2?12:-1;const next=head+delta;const nr=Math.floor(next/12);if(nr<0||nr>=12||(snakeDirection===1&&col===11)||(snakeDirection===3&&col===0)||snakeBody.includes(next)&&next!==snakeBody[snakeBody.length-1]){snakeOver=true;if(snakeTimer)clearInterval(snakeTimer);drawSnake();return;}snakeBody.unshift(next);if(next===snakeFood){snakeScore++;playTone(820,0.1);if(snakeScore>=10){snakeOver=true;recordWin('snake');if(snakeTimer)clearInterval(snakeTimer);}else placeSnakeFood();}else snakeBody.pop();drawSnake();}
function drawSnake(){const el=document.querySelector('#snakeBoard');if(el)el.innerHTML=Array.from({length:144},(_,i)=>'<div class="snake-cell '+(snakeBody.includes(i)?'body':'')+(snakeBody[0]===i?' head':'')+(snakeFood===i?' food':'')+'"></div>').join('');const status=document.querySelector('#snakeStatus');if(status)status.textContent=snakeOver?(snakeScore>=10?'Ten apples! You win!':'Game over · Score '+snakeScore+' · Restart to try again.'):'Score '+snakeScore+' / 10 · Use arrow keys or WASD.';}
function renderSnake(){if(!snakeStarted&&!snakeOver)resetSnake();return '<section class="game-panel"><div class="game-toolbar"><div><p class="eyebrow">ARCADE · CLASSIC</p><h2>Snake.</h2><p>Eat ten apples. Do not hit the walls or your tail.</p></div><button class="secondary" id="snakeStart">Start / Restart ↻</button></div><p id="snakeStatus" class="game-status">Score 0 / 10 · Use arrow keys or WASD.</p><div id="snakeBoard" class="snake-board">'+Array.from({length:144},(_,i)=>'<div class="snake-cell '+(snakeBody.includes(i)?'body':'')+(snakeBody[0]===i?' head':'')+(snakeFood===i?' food':'')+'"></div>').join('')+'</div><div class="direction-pad"><button data-snake-dir="0">↑</button><div><button data-snake-dir="3">←</button><button data-snake-dir="2">↓</button><button data-snake-dir="1">→</button></div></div></section>';}
const chessGame=new Chess();let chessSelected:Square|null=null;
function resetChess(){chessGame.reset();chessSelected=null;winRecorded=false;}
function clickChess(square:Square){if(chessGame.isGameOver())return;const piece=chessGame.get(square);if(chessSelected){const moves=chessGame.moves({square:chessSelected,verbose:true});if(moves.some(m=>m.to===square)){chessGame.move({from:chessSelected,to:square,promotion:'q'});playTone(620,0.07);chessSelected=null;if(chessGame.isCheckmate())recordWin('chess');drawChess();return;}}if(piece&&piece.color===chessGame.turn())chessSelected=square;else chessSelected=null;drawChess();}
function drawChess(){const legal=new Set(chessSelected?chessGame.moves({square:chessSelected,verbose:true}).map(m=>m.to):[]);const board=chessGame.board();const el=document.querySelector('#chessBoard');if(el)el.innerHTML=board.map((row,r)=>row.map((piece,c)=>{const square=('abcdefgh'[c]+(8-r)) as Square;return '<button class="chess-cell '+((r+c)%2?'dark':'light')+(chessSelected===square?' selected':'')+(legal.has(square)?' target':'')+'" data-chess="'+square+'">'+(piece?'<span class="chess-piece '+(piece.color==='w'?'white':'black')+'">'+({'p':'♟','n':'♞','b':'♝','r':'♜','q':'♛','k':'♚'}[piece.type])+'</span>':'')+'</button>';}).join('')).join('');const status=document.querySelector('#chessStatus');if(status)status.textContent=chessGame.isCheckmate()?'Checkmate! '+(chessGame.turn()==='w'?'Black':'White')+' wins.':chessGame.isDraw()?'Draw game.':(chessGame.turn()==='w'?'White':'Black')+' to move'+(chessGame.isCheck()?' · CHECK':'');}
function renderChess(){return '<section class="game-panel"><div class="game-toolbar"><div><p class="eyebrow">STRATEGY · TWO PLAYERS</p><h2>Chess.</h2><p>Full legal move validation, check, checkmate, castling, en passant, and queen promotion.</p></div><button class="secondary" id="chessReset">New game ↻</button></div><p id="chessStatus" class="game-status">White to move.</p><div id="chessBoard" class="chess-board">'+chessGame.board().map((row,r)=>row.map((piece,c)=>{const square='abcdefgh'[c]+(8-r);return '<button class="chess-cell '+((r+c)%2?'dark':'light')+'" data-chess="'+square+'">'+(piece?'<span class="chess-piece '+(piece.color==='w'?'white':'black')+'">'+({'p':'♟','n':'♞','b':'♝','r':'♜','q':'♛','k':'♚'}[piece.type])+'</span>':'')+'</button>';}).join('')).join('')+'</div></section>';}
const blockShapes=[[[1,1,1,1]],[[1,1],[1,1]],[[0,1,0],[1,1,1]],[[0,1,1],[1,1,0]],[[1,1,0],[0,1,1]],[[1,0,0],[1,1,1]],[[0,0,1],[1,1,1]]];
let blockBoard=Array<number>(180).fill(0);let blockShape:number[][]=blockShapes[0];let blockX=3,blockY=0,blockType=0,blockScore=0,blockLines=0,blockStarted=false,blockOver=false;let blockTimer:number|undefined;
function blockCan(x:number,y:number,shape:number[][]){for(let r=0;r<shape.length;r++)for(let c=0;c<shape[r].length;c++)if(shape[r][c]){const xx=x+c,yy=y+r;if(xx<0||xx>=10||yy>=18||yy>=0&&blockBoard[yy*10+xx])return false;}return true;}
function blockSpawn(){blockType=Math.floor(Math.random()*blockShapes.length);blockShape=blockShapes[blockType].map(row=>[...row]);blockX=3;blockY=0;if(!blockCan(blockX,blockY,blockShape)){blockOver=true;if(blockTimer)clearInterval(blockTimer);}}
function resetBlock(){winRecorded=false;if(blockTimer)clearInterval(blockTimer);blockBoard=Array(180).fill(0);blockScore=0;blockLines=0;blockStarted=false;blockOver=false;blockSpawn();}
function rotateBlock(){const rotated=blockShape[0].map((_,i)=>blockShape.map(row=>row[i]).reverse());if(blockCan(blockX,blockY,rotated))blockShape=rotated;drawBlock();}
function lockBlock(){blockShape.forEach((row,r)=>row.forEach((v,c)=>{if(v&&blockY+r>=0)blockBoard[(blockY+r)*10+blockX+c]=blockType+1;}));let cleared=0;for(let r=17;r>=0;r--){if(blockBoard.slice(r*10,r*10+10).every(Boolean)){blockBoard.splice(r*10,10);blockBoard.unshift(...Array(10).fill(0));cleared++;r++;}}if(cleared){playTone(680,0.12);blockLines+=cleared;blockScore+=[0,100,300,500,800][cleared];}if(blockLines>=10){blockOver=true;recordWin('blockfall');if(blockTimer)clearInterval(blockTimer);}else blockSpawn();}
function tickBlock(){if(!blockStarted||blockOver)return;if(blockCan(blockX,blockY+1,blockShape))blockY++;else lockBlock();drawBlock();}
function moveBlock(dx:number){if(!blockStarted||blockOver)return;if(blockCan(blockX+dx,blockY,blockShape))blockX+=dx;drawBlock();}
function softDropBlock(){if(!blockStarted||blockOver)return;if(blockCan(blockX,blockY+1,blockShape))blockY++;else lockBlock();drawBlock();}
function drawBlock(){const el=document.querySelector('#blockBoard');if(!el)return;const cells=[...blockBoard];blockShape.forEach((row,r)=>row.forEach((v,c)=>{const x=blockX+c,y=blockY+r;if(v&&y>=0&&y<18&&x>=0&&x<10)cells[y*10+x]=blockType+1;}));el.innerHTML=cells.map(v=>'<div class="block-cell '+(v?'filled color-'+v:'')+'"></div>').join('');const score=document.querySelector('#blockScore');if(score)score.textContent=String(blockScore);const lines=document.querySelector('#blockLines');if(lines)lines.textContent=String(blockLines);const status=document.querySelector('#blockStatus');if(status)status.textContent=blockOver?(blockLines>=10?'Ten lines cleared! You win.':'Game over · Restart to play again.'):'Clear ten lines to win.';}
function startBlock(){resetBlock();blockStarted=true;blockTimer=window.setInterval(tickBlock,480);drawBlock();}
function renderBlockfall(){if(!blockBoard.some(Boolean)&&!blockStarted&&!blockOver)resetBlock();return '<section class="game-panel"><div class="game-toolbar"><div><p class="eyebrow">ARCADE · FALLING BLOCKS</p><h2>Blockfall.</h2><p>Move and rotate falling shapes. Clear ten lines to win.</p></div><button class="secondary" id="blockStart">Start / Restart ↻</button></div><div class="typing-stats"><span>SCORE <b id="blockScore">'+blockScore+'</b></span><span>LINES <b id="blockLines">'+blockLines+'</b></span></div><p id="blockStatus" class="game-status">Clear ten lines to win.</p><div id="blockBoard" class="block-board">'+blockBoard.map(v=>'<div class="block-cell '+(v?'filled color-'+v:'')+'"></div>').join('')+'</div><div class="nim-actions"><button class="secondary" data-block="left">←</button><button class="secondary" data-block="rotate">↻</button><button class="secondary" data-block="right">→</button><button class="secondary" data-block="down">↓</button></div></section>';}
let pongY=105,pongAiY=105,pongBallX=210,pongBallY=140,pongVX=3,pongVY=2,pongLeft=0,pongRight=0,pongRunning=false,pongEnded=false,pongTimer:number|undefined;
function resetPongBall(direction:number){pongBallX=210;pongBallY=140;pongVX=3*direction;pongVY=(Math.random()-.5)*5;}
function drawPong(){const canvas=document.querySelector<HTMLCanvasElement>('#pongCanvas');const ctx=canvas?.getContext('2d');if(!ctx)return;ctx.clearRect(0,0,420,280);ctx.fillStyle='#26283b';ctx.fillRect(0,0,420,280);ctx.setLineDash([7,8]);ctx.strokeStyle='#686783';ctx.beginPath();ctx.moveTo(210,0);ctx.lineTo(210,280);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='#a99cff';ctx.fillRect(15,pongY,9,70);ctx.fillStyle='#7bd8b4';ctx.fillRect(396,pongAiY,9,70);ctx.beginPath();ctx.arc(pongBallX,pongBallY,7,0,Math.PI*2);ctx.fillStyle='#fff';ctx.fill();const score=document.querySelector('#pongScore');if(score)score.textContent=pongLeft+' : '+pongRight;const status=document.querySelector('#pongStatus');if(status)status.textContent=pongEnded?(pongLeft>=5?'You win!':'Computer wins. Try again.'):'First to five points wins. Use W/S or ↑/↓.';}
function tickPong(){if(!pongRunning||pongEnded)return;pongAiY+=Math.max(-3,Math.min(3,pongBallY-(pongAiY+35)))*.8;pongBallX+=pongVX;pongBallY+=pongVY;if(pongBallY<7||pongBallY>273)pongVY*=-1;if(pongVX<0&&pongBallX<30&&pongBallY>pongY-5&&pongBallY<pongY+75){pongVX=Math.abs(pongVX)*1.04;pongVY+=(pongBallY-(pongY+35))*.06;}if(pongVX>0&&pongBallX>390&&pongBallY>pongAiY-5&&pongBallY<pongAiY+75){pongVX=-Math.abs(pongVX)*1.04;pongVY+=(pongBallY-(pongAiY+35))*.06;}if(pongBallX<0){pongRight++;resetPongBall(1);}if(pongBallX>420){pongLeft++;resetPongBall(-1);}if(pongLeft>=5||pongRight>=5){pongEnded=true;pongRunning=false;if(pongTimer)clearInterval(pongTimer);if(pongLeft>=5)recordWin('pong');}drawPong();}
function startPong(){winRecorded=false;if(pongTimer)clearInterval(pongTimer);pongY=105;pongAiY=105;pongLeft=0;pongRight=0;pongEnded=false;pongRunning=true;resetPongBall(Math.random()<.5?1:-1);drawPong();pongTimer=window.setInterval(tickPong,16);}
function renderPong(){return '<section class="game-panel"><div class="game-toolbar"><div><p class="eyebrow">ARCADE · SPORTS</p><h2>Pong.</h2><p>Play against the computer. First to five points wins.</p></div><button class="secondary" id="pongStart">Start / Restart ↻</button></div><p id="pongStatus" class="game-status">First to five points wins. Use W/S or ↑/↓.</p><div class="arcade-canvas-wrap"><canvas id="pongCanvas" width="420" height="280"></canvas></div><div class="nim-actions"><button class="secondary" data-pong="up">↑ Move up</button><button class="secondary" data-pong="down">↓ Move down</button></div><p class="scoreline">SCORE <b id="pongScore">0 : 0</b></p></section>';}
let breakoutPaddle=170,breakoutX=210,breakoutY=330,breakoutVX=2.6,breakoutVY=-3.5,breakoutBricks=Array<boolean>(40).fill(true),breakoutLives=3,breakoutScore=0,breakoutRunning=false,breakoutOver=false,breakoutTimer:number|undefined;
function resetBreakoutBall(){breakoutX=210;breakoutY=330;breakoutVX=(Math.random()<.5?-1:1)*2.6;breakoutVY=-3.5;}
function resetBreakout(){winRecorded=false;if(breakoutTimer)clearInterval(breakoutTimer);breakoutPaddle=170;breakoutBricks=Array<boolean>(40).fill(true);breakoutLives=3;breakoutScore=0;breakoutRunning=false;breakoutOver=false;resetBreakoutBall();}
function drawBreakout(){const canvas=document.querySelector<HTMLCanvasElement>('#breakoutCanvas');const ctx=canvas?.getContext('2d');if(!ctx)return;ctx.clearRect(0,0,420,420);ctx.fillStyle='#202235';ctx.fillRect(0,0,420,420);for(let i=0;i<40;i++)if(breakoutBricks[i]){const r=Math.floor(i/8),c=i%8;ctx.fillStyle=['#9a83e8','#68c9d7','#70c99c','#e7b968','#e681a0'][r];ctx.fillRect(12+c*50,40+r*22,46,15);}ctx.fillStyle='#b8a7ff';ctx.fillRect(breakoutPaddle,390,80,10);ctx.beginPath();ctx.arc(breakoutX,breakoutY,7,0,Math.PI*2);ctx.fillStyle='#fff';ctx.fill();const score=document.querySelector('#breakoutScore');if(score)score.textContent=String(breakoutScore);const lives=document.querySelector('#breakoutLives');if(lives)lives.textContent=String(breakoutLives);const status=document.querySelector('#breakoutStatus');if(status)status.textContent=breakoutOver?(breakoutBricks.every(v=>!v)?'All bricks cleared! You win.':'Out of lives. Try again.'):'Clear every brick. Use A/D or arrow keys.';}
function tickBreakout(){if(!breakoutRunning||breakoutOver)return;breakoutX+=breakoutVX;breakoutY+=breakoutVY;if(breakoutX<7||breakoutX>413)breakoutVX*=-1;if(breakoutY<7)breakoutVY=Math.abs(breakoutVY);if(breakoutVY>0&&breakoutY>382&&breakoutY<405&&breakoutX>breakoutPaddle-7&&breakoutX<breakoutPaddle+87){breakoutVY=-Math.abs(breakoutVY);breakoutVX+=(breakoutX-(breakoutPaddle+40))*.035;}for(let i=0;i<40;i++)if(breakoutBricks[i]){const r=Math.floor(i/8),c=i%8,x=12+c*50,y=40+r*22;if(breakoutX>x-7&&breakoutX<x+53&&breakoutY>y-7&&breakoutY<y+22){breakoutBricks[i]=false;playTone(560,0.04);breakoutVY*=-1;breakoutScore+=10;break;}}if(breakoutBricks.every(v=>!v)){breakoutOver=true;breakoutRunning=false;recordWin('breakout');}if(breakoutY>425){breakoutLives--;if(breakoutLives<=0){breakoutOver=true;breakoutRunning=false;}else resetBreakoutBall();}drawBreakout();}
function startBreakout(){resetBreakout();breakoutRunning=true;drawBreakout();breakoutTimer=window.setInterval(tickBreakout,16);}
function renderBreakout(){if(!breakoutBricks.some(Boolean))resetBreakout();return '<section class="game-panel"><div class="game-toolbar"><div><p class="eyebrow">ARCADE · BRICK BREAKER</p><h2>Breakout.</h2><p>Clear all 40 bricks. You have three lives.</p></div><button class="secondary" id="breakoutStart">Start / Restart ↻</button></div><div class="typing-stats"><span>SCORE <b id="breakoutScore">'+breakoutScore+'</b></span><span>LIVES <b id="breakoutLives">'+breakoutLives+'</b></span></div><p id="breakoutStatus" class="game-status">Clear every brick. Use A/D or arrow keys.</p><div class="arcade-canvas-wrap"><canvas id="breakoutCanvas" width="420" height="420"></canvas></div><div class="nim-actions"><button class="secondary" data-breakout="left">←</button><button class="secondary" data-breakout="right">→</button></div></section>';}
let skyPlayer=190,skyHazards:{x:number;y:number;w:number;h:number}[]=[],skyTicks=0,skyRunning=false,skyOver=false,skyTimer:number|undefined;
function resetSky(){winRecorded=false;if(skyTimer)clearInterval(skyTimer);skyPlayer=190;skyHazards=[];skyTicks=0;skyRunning=false;skyOver=false;}
function drawSky(){const canvas=document.querySelector<HTMLCanvasElement>('#skyCanvas');const ctx=canvas?.getContext('2d');if(!ctx)return;ctx.clearRect(0,0,420,420);ctx.fillStyle='#171c31';ctx.fillRect(0,0,420,420);ctx.fillStyle='#353c5c';for(let i=0;i<12;i++)ctx.fillRect((i*67+skyTicks*2)%420,20+(i*43)%350,2,2);ctx.fillStyle='#a99cff';ctx.beginPath();ctx.moveTo(skyPlayer,370);ctx.lineTo(skyPlayer-17,405);ctx.lineTo(skyPlayer+17,405);ctx.closePath();ctx.fill();ctx.fillStyle='#f07d91';skyHazards.forEach(h=>ctx.fillRect(h.x,h.y,h.w,h.h));const status=document.querySelector('#skyStatus');if(status)status.textContent=skyOver?(skyTicks>=900?'Thirty seconds survived! You win.':'Collision! Try another flight.'):'Survive for 30 seconds · '+Math.floor(skyTicks/30)+' / 30';}
function tickSky(){if(!skyRunning||skyOver)return;skyTicks++;if(skyTicks%20===0)skyHazards.push({x:Math.random()*380,y:-25,w:20+Math.random()*22,h:18+Math.random()*20});skyHazards.forEach(h=>h.y+=4+skyTicks/450);skyHazards=skyHazards.filter(h=>h.y<430);if(skyHazards.some(h=>h.x<skyPlayer+14&&h.x+h.w>skyPlayer-14&&h.y<402&&h.y+h.h>370)){skyOver=true;skyRunning=false;if(skyTimer)clearInterval(skyTimer);}if(skyTicks>=900){skyOver=true;skyRunning=false;if(skyTimer)clearInterval(skyTimer);recordWin('sky-dodge');}drawSky();}
function startSky(){resetSky();skyRunning=true;drawSky();skyTimer=window.setInterval(tickSky,33);}
function renderSkyDodge(){if(!skyRunning&&!skyOver)resetSky();return '<section class="game-panel"><div class="game-toolbar"><div><p class="eyebrow">ARCADE · SURVIVAL</p><h2>Sky Dodge.</h2><p>Move left and right. Avoid falling hazards for 30 seconds.</p></div><button class="secondary" id="skyStart">Start / Restart ↻</button></div><p id="skyStatus" class="game-status">Survive for 30 seconds.</p><div class="arcade-canvas-wrap"><canvas id="skyCanvas" width="420" height="420"></canvas></div><div class="nim-actions"><button class="secondary" data-sky="left">← Move left</button><button class="secondary" data-sky="right">Move right →</button></div></section>';}
const nonogramSolution=[0,0,1,0,0,0,1,1,1,0,1,1,1,1,1,0,1,1,1,0,0,0,1,0,0];let nonogramMarks=Array<number>(25).fill(0);let nonogramWon=false;
function resetNonogram(){winRecorded=false;nonogramMarks=Array(25).fill(0);nonogramWon=false;}
function toggleNonogram(i:number,flag=false){if(nonogramWon)return;if(flag)nonogramMarks[i]=nonogramMarks[i]===2?0:2;else nonogramMarks[i]=nonogramMarks[i]===1?0:1;drawNonogram();}
function checkNonogram(){if(nonogramSolved(nonogramMarks,nonogramSolution)){nonogramWon=true;recordWin('nonogram');}drawNonogram();}
function drawNonogram(){const el=document.querySelector('#nonogramBoard');if(el)el.innerHTML=nonogramMarks.map((v,i)=>'<button class="nonogram-cell '+(v===1?'filled':v===2?'cross':'')+'" data-nono="'+i+'">'+(v===2?'×':'')+'</button>').join('');const status=document.querySelector('#nonogramStatus');if(status)status.textContent=nonogramWon?'Picture revealed! You win.':'Fill the cells to match the row and column clues. Right-click to mark an empty cell.';}
function renderNonogram(){return '<section class="game-panel"><div class="game-toolbar"><div><p class="eyebrow">PUZZLE · PICTURE LOGIC</p><h2>Nonogram.</h2><p>Numbers tell you how many consecutive filled cells appear in each row and column.</p></div><button class="secondary" id="nonoReset">New puzzle ↻</button></div><div class="nonogram-wrap"><div class="nonogram-col-clues"><span></span><span>1</span><span>3</span><span>5</span><span>3</span><span>1</span></div><div class="nonogram-main"><div class="nonogram-top-clues"><span>1</span><span>3</span><span>5</span><span>3</span><span>1</span></div><div id="nonogramBoard" class="nonogram-board">'+nonogramMarks.map((v,i)=>'<button class="nonogram-cell '+(v===1?'filled':v===2?'cross':'')+'" data-nono="'+i+'">'+(v===2?'×':'')+'</button>').join('')+'</div></div></div><p id="nonogramStatus" class="game-status">Fill the cells to match the clues.</p><div class="nim-actions"><button class="primary" id="nonoCheck">Check solution</button></div></section>';}
function cleanupActiveGame(){
 if(snakeTimer)clearInterval(snakeTimer);snakeTimer=undefined;snakeStarted=false;
 if(blockTimer)clearInterval(blockTimer);blockTimer=undefined;blockStarted=false;
 if(pongTimer)clearInterval(pongTimer);pongTimer=undefined;pongRunning=false;
 if(breakoutTimer)clearInterval(breakoutTimer);breakoutTimer=undefined;breakoutRunning=false;
 if(skyTimer)clearInterval(skyTimer);skyTimer=undefined;skyRunning=false;
 if(simonTimer)clearTimeout(simonTimer);simonTimer=undefined;simonSequence=[];simonLocked=false;simonFlash=-1;
 if(memoryTimer)clearTimeout(memoryTimer);memoryTimer=undefined;memoryOpen=[];memoryLocked=false;
 if(reactionTimeout)clearTimeout(reactionTimeout);reactionTimeout=undefined;reactionState="idle";
 if(typingInterval)clearInterval(typingInterval);typingInterval=undefined;typingActive=false;
}
window.addEventListener("pagehide",cleanupActiveGame);
function render(){if(state.view==="Game"){shell(gameView());}else if(state.view==="Home"||state.view==="Games"||state.view==="Favorites"){shell(library());}else if(state.view==="Statistics"){shell(statsPage());}else if(state.view==="Achievements"){shell(achievementsPage());}else if(state.view==="Settings"){shell(settingsPage());}else{shell(library());}
 app.querySelector<HTMLDivElement>("#nonogramBoard")?.addEventListener("click",e=>{const cell=(e.target as HTMLElement).closest<HTMLButtonElement>("[data-nono]");if(cell)toggleNonogram(Number(cell.dataset.nono));});
 app.querySelector<HTMLDivElement>("#nonogramBoard")?.addEventListener("contextmenu",e=>{const cell=(e.target as HTMLElement).closest<HTMLButtonElement>("[data-nono]");if(cell){e.preventDefault();toggleNonogram(Number(cell.dataset.nono),true);}});
 app.querySelector<HTMLButtonElement>("#nonoCheck")?.addEventListener("click",checkNonogram);
 app.querySelector<HTMLButtonElement>("#nonoReset")?.addEventListener("click",()=>{resetNonogram();winRecorded=false;render()});
 app.querySelector<HTMLButtonElement>("#breakoutStart")?.addEventListener("click",startBreakout);
 app.querySelectorAll<HTMLButtonElement>("[data-breakout]").forEach(b=>b.addEventListener("click",()=>{breakoutPaddle=Math.max(0,Math.min(340,breakoutPaddle+(b.dataset.breakout==="left"?-28:28)));drawBreakout()}));
 app.querySelector<HTMLButtonElement>("#skyStart")?.addEventListener("click",startSky);
 app.querySelectorAll<HTMLButtonElement>("[data-sky]").forEach(b=>b.addEventListener("click",()=>{skyPlayer=Math.max(20,Math.min(400,skyPlayer+(b.dataset.sky==="left"?-30:30)));drawSky()}));
 app.querySelector<HTMLButtonElement>("#pongStart")?.addEventListener("click",startPong);
 app.querySelectorAll<HTMLButtonElement>("[data-pong]").forEach(b=>b.addEventListener("click",()=>{pongY=Math.max(0,Math.min(210,pongY+(b.dataset.pong==="up"?-35:35)));drawPong()}));
 app.querySelector<HTMLButtonElement>("#blockStart")?.addEventListener("click",startBlock);
 app.querySelectorAll<HTMLButtonElement>("[data-block]").forEach(b=>b.addEventListener("click",()=>{const d=b.dataset.block;if(d==="left")moveBlock(-1);else if(d==="right")moveBlock(1);else if(d==="rotate")rotateBlock();else softDropBlock()}));
 app.querySelector<HTMLButtonElement>("#snakeStart")?.addEventListener("click",startSnake);
 app.querySelectorAll<HTMLButtonElement>("[data-snake-dir]").forEach(b=>b.addEventListener("click",()=>{const d=Number(b.dataset.snakeDir);if(Math.abs(d-snakeDirection)!==2)snakeNextDirection=d;if(!snakeStarted&&!snakeOver)startSnake()}));
 app.querySelector<HTMLDivElement>("#chessBoard")?.addEventListener("click",e=>{const cell=(e.target as HTMLElement).closest<HTMLButtonElement>("[data-chess]");if(cell)clickChess(cell.dataset.chess as Square);});
 app.querySelector<HTMLButtonElement>("#chessReset")?.addEventListener("click",()=>{resetChess();render()});
 app.querySelector<HTMLDivElement>("#reversiBoard")?.addEventListener("click",e=>{const cell=(e.target as HTMLElement).closest<HTMLButtonElement>("[data-reversi]");if(cell)playReversi(Number(cell.dataset.reversi));});
 app.querySelector<HTMLButtonElement>("#reversiReset")?.addEventListener("click",()=>{resetReversi();winRecorded=false;render()});
 app.querySelector<HTMLDivElement>("#checkersBoard")?.addEventListener("click",e=>{const cell=(e.target as HTMLElement).closest<HTMLButtonElement>("[data-checker]");if(cell)clickCheckers(Number(cell.dataset.checker));});
 app.querySelector<HTMLButtonElement>("#checkersReset")?.addEventListener("click",()=>{resetCheckers();winRecorded=false;render()});
 app.querySelectorAll<HTMLButtonElement>("[data-simon]").forEach(b=>b.addEventListener("click",()=>pressSimon(Number(b.dataset.simon))));
 app.querySelector<HTMLButtonElement>("#simonReset")?.addEventListener("click",()=>{resetSimon();render()});
 app.querySelectorAll<HTMLInputElement>("[data-sudoku]").forEach(b=>b.addEventListener("input",()=>{const i=Number(b.dataset.sudoku);const value=Number(b.value);sudokuValues[i]=value>=1&&value<=9?value:0;}));
 app.querySelector<HTMLButtonElement>("#sudokuCheck")?.addEventListener("click",checkSudoku);
 app.querySelector<HTMLButtonElement>("#sudokuReset")?.addEventListener("click",()=>{sudokuValues=[...sudokuGivens];winRecorded=false;render()});
 app.querySelector<HTMLButtonElement>("#mazeReset")?.addEventListener("click",()=>{mazePlayer=10;mazeWon=false;winRecorded=false;render()});
 app.querySelectorAll<HTMLButtonElement>("[data-maze-dir]").forEach(b=>b.addEventListener("click",()=>{const d=b.dataset.mazeDir;if(d==="up")moveMaze(-1,0);if(d==="down")moveMaze(1,0);if(d==="left")moveMaze(0,-1);if(d==="right")moveMaze(0,1)}));
 app.querySelector<HTMLButtonElement>("#mineFlagToggle")?.addEventListener("click",()=>{mineFlagMode=!mineFlagMode;drawMines()});
 app.querySelector<HTMLDivElement>("#mineBoard")?.addEventListener("click",e=>{const cell=(e.target as HTMLElement).closest<HTMLButtonElement>("[data-mine]");if(cell)mineFlagMode?toggleMineFlag(Number(cell.dataset.mine)):revealMine(Number(cell.dataset.mine));});
 app.querySelector<HTMLDivElement>("#mineBoard")?.addEventListener("contextmenu",e=>{const cell=(e.target as HTMLElement).closest<HTMLButtonElement>("[data-mine]");if(cell){e.preventDefault();toggleMineFlag(Number(cell.dataset.mine));}});
 app.querySelector<HTMLButtonElement>("#mineReset")?.addEventListener("click",()=>{resetMines();render()});
 app.querySelector<HTMLDivElement>("#connectBoard")?.addEventListener("click",e=>{const cell=(e.target as HTMLElement).closest<HTMLButtonElement>("[data-connect]");if(cell)dropConnect(Number(cell.dataset.connect));});
 app.querySelector<HTMLButtonElement>("#connectReset")?.addEventListener("click",()=>{resetConnect();winRecorded=false;render()});
 app.querySelector<HTMLButtonElement>("[data-daily]")?.addEventListener("click",()=>{cleanupActiveGame();state.active=getDailyGame().id;state.view="Game";winRecorded=false;recordPlay(state.active);render()});
 app.querySelector<HTMLButtonElement>("#soundToggle")?.addEventListener("click",()=>{soundEnabled=!soundEnabled;localStorage.setItem("pa-sound",String(soundEnabled));render()});
 app.querySelector<HTMLButtonElement>("#clearData")?.addEventListener("click",()=>{if(confirm("Clear all Pocket Arcade data stored in this browser?")){localStorage.removeItem("pa-stats");localStorage.removeItem("pa-favorites");localStorage.removeItem("pa-2048-best");localStorage.removeItem("pa-sound");location.reload();}});
 app.querySelector<HTMLDivElement>("#lightsBoard")?.addEventListener("click",e=>{const cell=(e.target as HTMLElement).closest<HTMLButtonElement>("[data-light]");if(cell){toggleLight(Number(cell.dataset.light));drawLights();}});
 app.querySelector<HTMLButtonElement>("#lightsReset")?.addEventListener("click",()=>{resetLights();winRecorded=false;drawLights()});
 app.querySelectorAll<HTMLButtonElement>("[data-take]").forEach(b=>b.addEventListener("click",()=>takeNim(Number(b.dataset.take))));
 app.querySelector<HTMLButtonElement>("#nimReset")?.addEventListener("click",()=>{resetNim();winRecorded=false;render()});
 app.querySelector<HTMLButtonElement>("#reactionButton")?.addEventListener("click",()=>reactionState==="idle"||reactionState==="done"?startReaction():hitReaction());
 app.querySelector<HTMLButtonElement>("#typingStart")?.addEventListener("click",startTyping);
 app.querySelector<HTMLInputElement>("#typingInput")?.addEventListener("input",e=>{const target=e.currentTarget as HTMLInputElement;if(target.value.includes(" "))submitTyping(target.value.trim())});
 app.querySelector<HTMLInputElement>("#typingInput")?.addEventListener("keydown",e=>{const target=e.currentTarget as HTMLInputElement;if(e.key==="Enter")submitTyping(target.value)});
 app.querySelector<HTMLDivElement>("#ticBoard")?.addEventListener("click",e=>{const cell=(e.target as HTMLElement).closest<HTMLButtonElement>("[data-tic]");if(cell)playTicTacToe(Number(cell.dataset.tic));});
 app.querySelector<HTMLButtonElement>("#ticReset")?.addEventListener("click",()=>{resetTicTacToe();winRecorded=false;render()});
 app.querySelector<HTMLDivElement>("#memoryBoard")?.addEventListener("click",e=>{const card=(e.target as HTMLElement).closest<HTMLButtonElement>("[data-memory]");if(card)memoryPick(Number(card.dataset.memory));});
 app.querySelector<HTMLButtonElement>("#memoryReset")?.addEventListener("click",()=>{resetMemory();winRecorded=false;render()});
 app.querySelectorAll<HTMLButtonElement>("[data-play]").forEach(b=>b.addEventListener("click",()=>{cleanupActiveGame();state.active=b.dataset.play!;state.view="Game";winRecorded=false;recordPlay(state.active);render()}));
 app.querySelectorAll<HTMLButtonElement>("[data-fav]").forEach(b=>b.addEventListener("click",()=>{const id=b.dataset.fav!;state.favorites.has(id)?state.favorites.delete(id):state.favorites.add(id);localStorage.setItem("pa-favorites",JSON.stringify([...state.favorites]));render()}));
 app.querySelectorAll<HTMLButtonElement>("[data-category]").forEach(b=>b.addEventListener("click",()=>{state.category=b.dataset.category!;render()}));
 const search=app.querySelector<HTMLInputElement>("#search");search?.addEventListener("input",()=>{state.query=search.value;const pos=search.selectionStart;render();

const next=app.querySelector<HTMLInputElement>("#search");next?.focus();next?.setSelectionRange(pos,pos);});
 app.querySelector<HTMLButtonElement>("#reset2048")?.addEventListener("click",()=>{new2048();winRecorded=false;draw2048()});
 app.querySelectorAll<HTMLButtonElement>("[data-dir]").forEach(b=>b.addEventListener("click",()=>move2048(b.dataset.dir!)));
 app.querySelector<HTMLButtonElement>("[data-scroll]")?.addEventListener("click",()=>document.querySelector(".library")?.scrollIntoView({behavior:"smooth"}));
}
window.addEventListener("keydown",e=>{if(state.active==="breakout"){if(e.key==="ArrowLeft"||e.key==="a")breakoutPaddle=Math.max(0,breakoutPaddle-20);if(e.key==="ArrowRight"||e.key==="d")breakoutPaddle=Math.min(340,breakoutPaddle+20);drawBreakout();}if(state.active==="sky-dodge"){if(e.key==="ArrowLeft"||e.key==="a")skyPlayer=Math.max(20,skyPlayer-20);if(e.key==="ArrowRight"||e.key==="d")skyPlayer=Math.min(400,skyPlayer+20);drawSky();}if(state.active==="pong"){if(e.key==="w"||e.key==="ArrowUp")pongY=Math.max(0,pongY-18);if(e.key==="s"||e.key==="ArrowDown")pongY=Math.min(210,pongY+18);drawPong();}if(state.active==="blockfall"){if(e.key==="ArrowLeft")moveBlock(-1);if(e.key==="ArrowRight")moveBlock(1);if(e.key==="ArrowDown")softDropBlock();if(e.key==="ArrowUp")rotateBlock();}if(state.active==="snake"){const dirs:Record<string,number>={ArrowUp:0,w:0,ArrowRight:1,d:1,ArrowDown:2,s:2,ArrowLeft:3,a:3};const d=dirs[e.key];if(d!==undefined){e.preventDefault();if(Math.abs(d-snakeDirection)!==2)snakeNextDirection=d;if(!snakeStarted&&!snakeOver)startSnake();}}if(state.active==="maze-escape"){const moves:Record<string,[number,number]>={ArrowUp:[-1,0],w:[-1,0],ArrowDown:[1,0],s:[1,0],ArrowLeft:[0,-1],a:[0,-1],ArrowRight:[0,1],d:[0,1]};const move=moves[e.key];if(move){e.preventDefault();moveMaze(move[0],move[1]);}}if(state.active==="2048"&&["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key)){e.preventDefault();move2048(e.key.slice(5).toLowerCase());}});
if ("serviceWorker" in navigator && import.meta.env.PROD) {
  void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}service-worker.js`).catch((error: unknown) => {
    console.error("Pocket Arcade offline support could not be registered:", error);
  });
}
render();
