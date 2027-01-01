(() => {
"use strict";
const SUITS = ["♠","♥","♦","♣"];
const SUIT_NAMES = {"♠":"spades","♥":"hearts","♦":"diamonds","♣":"clubs"};
const RED = new Set(["♥","♦"]);
const RANKS = ["A","2","3","4","5","6","7","8","9","10","J","Q","K"];
const rankValue = r => RANKS.indexOf(r)+1;
const $ = s => document.querySelector(s);
const columns = Array.from(document.querySelectorAll(".column"));
const foundations = Array.from(document.querySelectorAll(".foundation"));
const stockEl=$("#stock"), wasteEl=$("#waste"), movesEl=$("#moves"), remainingEl=$("#remaining"), stateEl=$("#state"), toastEl=$("#toast");
let state, history=[], selected=null, toastTimer=null;

function freshGame(){
 const deck=[];
 SUITS.forEach(s=>RANKS.forEach(r=>deck.push({id:s+"-"+r,suit:s,rank:r,faceUp:false})));
 for(let i=deck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}
 const tableau=Array.from({length:7},()=>[]);
 for(let c=0;c<7;c++)for(let n=0;n<=c;n++){const card=deck.pop();card.faceUp=n===c;tableau[c].push(card);}
 state={stock:deck,waste:[],foundations:[[],[],[],[]],tableau,moves:0};
 history=[];selected=null;render();
}
function snapshot(){history.push(JSON.stringify(state));if(history.length>100)history.shift();}
function undo(){if(!history.length){notify("戻せる手がありません");return;}state=JSON.parse(history.pop());selected=null;render();}
function notify(msg){toastEl.textContent=msg;toastEl.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>toastEl.classList.remove("show"),1700);}
function topCard(pile){return pile[pile.length-1]||null;}
function render(){
 stockEl.classList.toggle("empty",state.stock.length===0);
 stockEl.innerHTML=state.stock.length?'<span class="stock-count">'+state.stock.length+'</span>':'<span aria-hidden="true">↻</span>';
 wasteEl.innerHTML="";
 const waste=topCard(state.waste);
 if(waste)wasteEl.appendChild(makeCard(waste,{type:"waste"}));
 foundations.forEach((el,i)=>{el.innerHTML="";el.classList.toggle("has-card",state.foundations[i].length>0);el.dataset.suit=state.foundations[i].length?"":SUITS[i];const card=topCard(state.foundations[i]);if(card)el.appendChild(makeCard(card,{type:"foundation",index:i}));});
 columns.forEach((el,i)=>{
  el.innerHTML="";let y=0;
  state.tableau[i].forEach((card,j)=>{const node=makeCard(card,{type:"tableau",column:i,index:j});node.style.top=y+"px";node.style.zIndex=String(j+1);el.appendChild(node);y+=card.faceUp?31:22;});
  el.style.height=Math.max(parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--card-h"))||120,y+4)+"px";
 });
 movesEl.textContent=state.moves;remainingEl.textContent=state.stock.length;
 stateEl.textContent=won()?"クリア！":"プレイ中";
}
function makeCard(card,where){
 const el=document.createElement("div");
 el.className="card "+(card.faceUp?(RED.has(card.suit)?"red":"black"):"face-down");
 el.dataset.pile=where.type;
 if(where.column!==undefined)el.dataset.column=where.column;
 if(where.index!==undefined)el.dataset.index=where.index;
 if(where.type==="foundation")el.dataset.foundation=where.index;
 if(!card.faceUp)return el;
 el.dataset.cardId=card.id;
 const corner='<span class="corner"><span>'+card.rank+'</span><span class="suit-small">'+card.suit+'</span></span><span class="corner bottom"><span>'+card.rank+'</span><span class="suit-small">'+card.suit+'</span></span>';
 el.innerHTML=corner+(["J","Q","K"].includes(card.rank)?courtArt(card):pipArt(card));
 if(selected&&selected.cardId===card.id)el.classList.add("selected");
 el.addEventListener("dblclick",e=>{e.stopPropagation();if(where.type==="waste"||where.type==="tableau")autoFoundation(where);});
 return el;
}
function pipArt(card){
 const n=rankValue(card.rank);if(n===1)return '<div class="pip-field"><span style="grid-area:2/2/4/3;font-size:2.5em">'+card.suit+'</span></div>';
 let positions=[];
 const base=[[2,2],[1,1],[1,3],[3,1],[3,3],[1,2],[2,1],[2,3],[3,2],[4,2]];
 for(let i=0;i<n;i++){const p=base[i];positions.push('<span style="grid-area:'+p[0]+'/'+p[1]+'">'+card.suit+'</span>');}
 return '<div class="pip-field">'+positions.join("")+'</div>';
}
function courtArt(card){
 const suitColor=RED.has(card.suit)?"#b32636":"#20374b";
 const hair=card.rank==="Q"?"#5a3a2c":"#302720";
 const crown=card.rank==="K"?"<path d='M-37 -48 L-30 -69 L-13 -54 L0 -76 L13 -54 L30 -69 L37 -48 Z' fill='#d5ad58' stroke='#77572b' stroke-width='3'/>":"<path d='M-34 -48 Q-42 -70 -23 -67 Q-10 -83 0 -64 Q14 -82 24 -65 Q42 -69 34 -48 Z' fill='#d5ad58' stroke='#77572b' stroke-width='3'/>";
 return '<div class="court-art"><svg viewBox="0 0 100 150" role="img" aria-label="'+card.rank+' '+card.suit+'"><rect x="3" y="3" width="94" height="144" rx="5" fill="#f4ead2" stroke="'+suitColor+'" stroke-width="2"/><path d="M9 9H91V141H9Z" fill="none" stroke="#b5965d"/><g transform="translate(50 76)"><path d="M-39 65 Q-42 20 -25 4 L-18 -4 H18 L25 4 Q42 20 39 65Z" fill="'+suitColor+'" stroke="#312a26" stroke-width="2"/><path d="M-18 -2 L0 31 L18 -2 L12 53 H-12Z" fill="#eee0bd" stroke="#987b4d" stroke-width="2"/><path d="M-17 -46 Q-22 -25 -17 -8 Q-12 10 0 12 Q12 10 17 -8 Q22 -25 17 -46Z" fill="#e6b98e" stroke="#624a3c" stroke-width="2"/><path d="M-18 -28 Q-23 -57 0 -59 Q23 -57 18 -28 L13 -37 Q0 -45 -13 -37Z" fill="'+hair+'"/>'+crown+'<path d="M-11 -20H-4 M4 -20H11" stroke="#392a25" stroke-width="2" stroke-linecap="round"/><path d="M-6 -4Q0 1 6 -4" fill="none" stroke="#8d4740" stroke-width="2"/><path d="M-29 17L-39 48 M29 17L39 48" stroke="#d5ad58" stroke-width="4"/><path d="M-6 28L0 39L6 28" fill="none" stroke="'+suitColor+'" stroke-width="3"/></g><text x="50" y="137" text-anchor="middle" font-size="8" font-family="Georgia" fill="'+suitColor+'">ROYAL COURT</text></svg></div>';
}
function stockAction(){
 if(state.stock.length){snapshot();const card=state.stock.pop();card.faceUp=true;state.waste.push(card);state.moves++;selected=null;render();return;}
 if(state.waste.length){snapshot();state.stock=state.waste.reverse().map(c=>({...c,faceUp:false}));state.waste=[];state.moves++;selected=null;render();return;}
 notify("山札がありません");
}
function sourcePile(sel){
 if(sel.type==="waste")return state.waste;
 if(sel.type==="tableau")return state.tableau[sel.column];
 if(sel.type==="foundation")return state.foundations[sel.index];
 return [];
}
function selectedCards(){
 const pile=sourcePile(selected);
 if(selected.type==="tableau")return pile.slice(selected.index);
 return pile.slice(-1);
}
function selectFromCard(el){
 const type=el.dataset.pile;
 if(type==="foundation")return;
 const cardId=el.dataset.cardId;
 if(selected&&selected.cardId===cardId){selected=null;render();return;}
 if(type==="tableau"){
  const col=Number(el.dataset.column),index=Number(el.dataset.index);
  if(!state.tableau[col][index].faceUp)return;
  if(selected&&tryMove({type:"tableau",column:col,index}))return;
  selected={type,column:col,index,cardId};render();return;
 }
 if(type==="waste"){
  if(selected&&tryMove({type:"waste"}))return;
  selected={type:"waste",cardId};render();
 }
}
function canPlaceOnTableau(cards,target){
 const first=cards[0],top=topCard(target);
 if(!first)return false;
 if(!top)return first.rank==="K";
 return top.faceUp&&RED.has(top.suit)!==RED.has(first.suit)&&rankValue(top.rank)===rankValue(first.rank)+1;
}
function tryMove(dest){
 if(!selected)return false;
 if(dest.type==="tableau"&&selected.type==="tableau"&&dest.column===selected.column)return false;
 const moving=selectedCards();if(!moving.length)return false;
 if(dest.type==="tableau"){
  const target=state.tableau[dest.column];if(!canPlaceOnTableau(moving,target))return false;
  snapshot();const source=sourcePile(selected);source.splice(source.length-moving.length,moving.length);target.push(...moving);afterMove(source);return true;
 }
 if(dest.type==="foundation"){
  if(moving.length!==1)return false;
  const card=moving[0],target=state.foundations[dest.index],top=topCard(target);
  if(top){if(card.suit!==top.suit||rankValue(card.rank)!==rankValue(top.rank)+1)return false;}
  else if(card.rank!=="A")return false;
  snapshot();const source=sourcePile(selected);source.pop();target.push(card);afterMove(source);return true;
 }
 return false;
}
function afterMove(source){const top=topCard(source);if(top&&source!==state.waste&&source!==state.stock&&!top.faceUp)top.faceUp=true;state.moves++;selected=null;render();if(won())notify("ゲームクリア！");
}
function autoFoundation(where){
 const sel=where.type==="tableau"?{type:"tableau",column:where.column,index:where.index}:{type:"waste"};
 const pile=sourcePile(sel),card=where.type==="tableau"?pile[where.index]:topCard(pile);
 if(!card)return;
 const targetIndex=SUITS.indexOf(card.suit);
 selected={...sel,cardId:card.id};
 if(!tryMove({type:"foundation",index:targetIndex}))notify("組札には移動できません");
}
function won(){return state&&state.foundations.every(p=>p.length===13);}
stockEl.addEventListener("click",stockAction);
stockEl.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();stockAction();}});
wasteEl.addEventListener("click",e=>{const card=e.target.closest(".card");if(card)selectFromCard(card);});
columns.forEach((col,i)=>{
 col.addEventListener("click",e=>{const card=e.target.closest(".card");if(card){selectFromCard(card);return;}if(selected)tryMove({type:"tableau",column:i});});
});
foundations.forEach((el,i)=>el.addEventListener("click",e=>{if(e.target.closest(".card"))return;if(selected&&!tryMove({type:"foundation",index:i}))notify("そのカードは組札に置けません");}));
$("#undo").addEventListener("click",undo);
$("#new").addEventListener("click",()=>{if(confirm("新しいゲームを始めますか？"))freshGame();});
freshGame();
})();