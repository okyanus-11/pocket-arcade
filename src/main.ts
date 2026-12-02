/// <reference types="vite/client" />
import "./style.css";
import { hasMoves, moveBoard, spawnTile, type Direction } from "./games/2048/engine";

type Category = "Arcade" | "Puzzle" | "Strategy" | "Quick";
type Game = { id: string; name: string; category: Category; description: string; icon: string; status: "ready" | "in-progress" };
const games: Game[] = [
  ["snake","Snake","Arcade","Eat, grow, and avoid your own tail.","🐍"],
  ["blockfall","Blockfall","Arcade","Fit falling shapes and clear lines.","🧱"],
  ["pong","Pong","Arcade","A timeless paddle duel.","🏓"],
  ["breakout","Breakout","Arcade","Bounce the ball and clear the wall.","🟪"],
  ["sky-dodge","Sky Dodge","Arcade","Survive an endless stream of hazards.","✈️"],
  ["2048","2048","Puzzle","Merge matching tiles to reach 2048.","🔢"],
  ["minesweeper","Minesweeper","Puzzle","Clear the board without hitting a mine.","💣"],
  ["sudoku","Sudoku","Puzzle","Complete the classic number grid.","🔠"],
  ["lights-out","Lights Out","Puzzle","Turn every light off.","💡"],
  ["memory-match","Memory Match","Puzzle","Find every matching pair.","🃏"],
  ["nonogram","Nonogram","Puzzle","Use the clues to reveal a picture.","🧩"],
  ["maze-escape","Maze Escape","Puzzle","Find your way through the maze.","🌀"],
  ["tic-tac-toe","Tic-Tac-Toe","Strategy","Get three in a row.","❎"],
  ["connect-four","Connect Four","Strategy","Connect four pieces before your rival.","🔴"],
  ["reversi","Reversi","Strategy","Outflank your opponent.","⚫"],
  ["checkers","Checkers","Strategy","Capture pieces and reach the far side.","♟️"],
  ["chess","Chess","Strategy","The classic game of kings.","♜"],
  ["nim","Nim","Strategy","Take the final counter to win.","🪵"],
  ["simon","Simon","Quick","Repeat the growing light sequence.","🎛️"],
  ["reaction-test","Reaction Test","Quick","Measure how quickly you react.","⚡"],
  ["typing-sprint","Typing Sprint","Quick","Type fast and accurately.","⌨️"]
].map(([id,name,category,description,icon]) => ({id,name,category:category as Category,description,icon,status:["2048","tic-tac-toe","memory-match"].includes(id)?"ready":"in-progress"} as Game));

const app = document.querySelector<HTMLDivElement>("#app")!;
const state = { query: "", category: "All", view: "Home", active: "", favorites: new Set<string>(JSON.parse(localStorage.getItem("pa-favorites") ?? "[]") as string[]) };
const esc = (s: string) => s.replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));
function shell(content: string) {
  app.innerHTML = `<aside class="sidebar"><a class="brand" href="#"><span class="brand-mark">P</span><span>pocket<span class="muted">arcade</span></span></a><nav>${["Home","Games","Favorites","Achievements","Statistics","Settings"].map(v=>`<button class="nav-item ${state.view===v?"selected":""}" data-view="${v}"><span>${({Home:"⌂",Games:"▦",Favorites:"♡",Achievements:"✦",Statistics:"▥",Settings:"⚙"} as Record<string,string>)[v]}</span>${v}</button>`).join("")}</nav><div class="sidebar-foot"><span class="online-dot"></span> Offline-first by design</div></aside><main><header><div><p class="eyebrow">YOUR PERSONAL GAME ROOM</p><h1>${state.view==="Game"?esc(games.find(g=>g.id===state.active)?.name ?? "Game"):state.view}</h1></div><div class="header-pill">21 <span>GAMES</span></div></header>${content}</main>`;
  app.querySelectorAll<HTMLButtonElement>("[data-view]").forEach(b=>b.addEventListener("click",()=>{state.view=b.dataset.view!;state.active="";render()}));
}
function card(g: Game) { return `<article class="game-card"><div class="card-top"><span class="game-icon">${g.icon}</span><button class="fav ${state.favorites.has(g.id)?"on":""}" data-fav="${g.id}" aria-label="Toggle favorite">${state.favorites.has(g.id)?"♥":"♡"}</button></div><div class="card-copy"><span class="tag">${g.category}</span><h3>${g.name}</h3><p>${g.description}</p></div><div class="card-bottom"><span class="status ${g.status}">${g.status==="ready"?"PLAYABLE":"IN DEVELOPMENT"}</span><button class="play" data-play="${g.id}">${g.status==="ready"?"Play →":"Preview"}</button></div></article>`; }
function library() {
  const visible=games.filter(g=>(state.category==="All"||g.category===state.category)&&(g.name+" "+g.description).toLowerCase().includes(state.query.toLowerCase())&&(state.view!=="Favorites"||state.favorites.has(g.id)));
  return `<section class="hero"><div><span class="hero-kicker">PRESS START</span><h2>Small games.<br><em>Big breaks.</em></h2><p>Take five, chase a high score, or get lost in a puzzle.</p><button class="primary" data-scroll>Explore all games <span>↘</span></button></div><div class="hero-art"><div class="orbit orbit-a"></div><div class="orbit orbit-b"></div><div class="hero-cube">✦</div><span class="float f1">2048</span><span class="float f2">♟</span><span class="float f3">✕</span></div></section><section class="library"><div class="section-head"><div><p class="eyebrow">THE COLLECTION</p><h2>Pick your game <span class="count">${visible.length.toString().padStart(2,"0")}</span></h2></div><input id="search" placeholder="⌕  Find a game..." value="${esc(state.query)}" /></div><div class="filters">${["All","Arcade","Puzzle","Strategy","Quick"].map(c=>`<button data-category="${c}" class="${state.category===c?"active":""}">${c}</button>`).join("")}</div><div class="grid">${visible.map(card).join("")||'<p class="empty">No games found. Try another search.</p>'}</div></section>`;
}
function gameView() {
 const g=games.find(x=>x.id===state.active);
 if(!g)return library();
 if(g.id==="2048") return render2048();
 if(g.id==="tic-tac-toe") return renderTicTacToe();
 if(g.id==="memory-match") return renderMemoryMatch();
 return `<section class="game-panel"><div class="game-placeholder"><span>${g.icon}</span><h2>${g.name}</h2><p>${g.description}</p><p class="notice">This game is in the implementation queue. The library is being built incrementally; it is not being presented as finished.</p><button class="primary" data-view="Games">Back to games</button></div></section>`;
}
let board:number[]=[];
let score2048=0;
function new2048(){board=Array(16).fill(0);score2048=0;board=spawnTile(spawnTile(board));}
function move2048(dir:string){const result=moveBoard(board,dir as Direction);if(result.changed){board=spawnTile(result.board);score2048+=result.score;const best=Number(localStorage.getItem("pa-2048-best")||0);localStorage.setItem("pa-2048-best",String(Math.max(best,score2048)));draw2048();}}

function draw2048(){const el=document.querySelector("#board2048");if(el)el.innerHTML=board.map(v=>`<div class="tile t${v}">${v||""}</div>`).join("");const score=document.querySelector("#score2048");if(score)score.textContent=String(score2048);const best=document.querySelector("#best2048");if(best)best.textContent=localStorage.getItem("pa-2048-best")||"0";const over=document.querySelector("#over2048");if(over)over.textContent=hasMoves(board)?"":"No moves left — start a new game.";}
function render2048(){if(board.length!==16)new2048();return `<section class="game-panel"><div class="game-toolbar"><div><p class="eyebrow">PUZZLE · CLASSIC</p><h2>Join the numbers.</h2><p>Use your arrow keys or the buttons to slide tiles.</p></div><button class="secondary" id="reset2048">New game ↻</button></div><div class="scoreline">SCORE <b id="score2048">${score2048}</b> · BEST <b id="best2048">${localStorage.getItem("pa-2048-best")||"0"}</b></div><p id="over2048" class="notice"></p><div id="board2048" class="board2048">${board.map(v=>`<div class="tile t${v}">${v||""}</div>`).join("")}</div><div class="direction-pad"><button data-dir="up">↑</button><div><button data-dir="left">←</button><button data-dir="down">↓</button><button data-dir="right">→</button></div></div></section>`;}

let ticCells = Array<string>(9).fill("");
let ticTurn = "X";
let ticResult = "";
function resetTicTacToe(){ticCells=Array(9).fill("");ticTurn="X";ticResult="";}
function playTicTacToe(index:number){
 if(ticCells[index]||ticResult)return;
 ticCells[index]=ticTurn;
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
 memoryOpen.push(index);
 if(memoryOpen.length===2){
  memoryMoves++;
  if(memoryDeck[memoryOpen[0]]===memoryDeck[memoryOpen[1]]){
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
 const status=document.querySelector("#memoryStatus");if(status)status.textContent=memoryMatched.length===memoryDeck.length?"All pairs found! 🎉":"Find all eight pairs.";
}
function renderMemoryMatch(){
 if(memoryDeck.length===0)resetMemory();
 return `<section class="game-panel"><div class="game-toolbar"><div><p class="eyebrow">PUZZLE · MEMORY</p><h2>Find the matching pairs.</h2><p>Flip two cards per turn. Match all eight pairs.</p></div><button class="secondary" id="memoryReset">Shuffle ↻</button></div><div class="scoreline">MOVES <b id="memoryMoves">${memoryMoves}</b></div><p id="memoryStatus" class="game-status">${memoryMatched.length===memoryDeck.length?"All pairs found! 🎉":"Find all eight pairs."}</p><div id="memoryBoard" class="memory-board">${memoryDeck.map((symbol,i)=>`<button class="memory-card ${memoryMatched.includes(i)?"matched":""}" data-memory="${i}">${memoryOpen.includes(i)||memoryMatched.includes(i)?symbol:"?"}</button>`).join("")}</div></section>`;
}

function render(){if(state.view==="Game"){shell(gameView());}else if(state.view==="Home"||state.view==="Games"||state.view==="Favorites"){shell(library());}else{shell(`<section class="game-panel"><p class="notice">${state.view} will be connected to persistent local data as shared systems are implemented.</p></section>`);}
 app.querySelectorAll<HTMLButtonElement>("[data-tic]").forEach(b=>b.addEventListener("click",()=>playTicTacToe(Number(b.dataset.tic))));
 app.querySelector<HTMLButtonElement>("#ticReset")?.addEventListener("click",()=>{resetTicTacToe();render()});
 app.querySelectorAll<HTMLButtonElement>("[data-memory]").forEach(b=>b.addEventListener("click",()=>memoryPick(Number(b.dataset.memory))));
 app.querySelector<HTMLButtonElement>("#memoryReset")?.addEventListener("click",()=>{resetMemory();render()});
 app.querySelectorAll<HTMLButtonElement>("[data-play]").forEach(b=>b.addEventListener("click",()=>{state.active=b.dataset.play!;state.view="Game";render()}));
 app.querySelectorAll<HTMLButtonElement>("[data-fav]").forEach(b=>b.addEventListener("click",()=>{const id=b.dataset.fav!;state.favorites.has(id)?state.favorites.delete(id):state.favorites.add(id);localStorage.setItem("pa-favorites",JSON.stringify([...state.favorites]));render()}));
 app.querySelectorAll<HTMLButtonElement>("[data-category]").forEach(b=>b.addEventListener("click",()=>{state.category=b.dataset.category!;render()}));
 const search=app.querySelector<HTMLInputElement>("#search");search?.addEventListener("input",()=>{state.query=search.value;const pos=search.selectionStart;render();

if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}service-worker.js`).catch((error: unknown) => {
      console.error("Pocket Arcade offline support could not be registered:", error);
    });
  });
}const next=app.querySelector<HTMLInputElement>("#search");next?.focus();next?.setSelectionRange(pos,pos);});
 app.querySelector<HTMLButtonElement>("#reset2048")?.addEventListener("click",()=>{new2048();draw2048()});
 app.querySelectorAll<HTMLButtonElement>("[data-dir]").forEach(b=>b.addEventListener("click",()=>move2048(b.dataset.dir!)));
 app.querySelector<HTMLButtonElement>("[data-scroll]")?.addEventListener("click",()=>document.querySelector(".library")?.scrollIntoView({behavior:"smooth"}));
}
window.addEventListener("keydown",e=>{if(state.active==="2048"&&["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key)){e.preventDefault();move2048(e.key.slice(5).toLowerCase());}});
render();
