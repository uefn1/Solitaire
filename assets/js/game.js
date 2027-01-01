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
  el.style.height="calc(var(--card-h) + "+y+"px)";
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
 const n=rankValue(card.rank);
 if(n===1)return '<div class="pip-field ace"><span class="pip ace-pip">'+card.suit+'</span></div>';
 const layouts={2:[[1,2],[5,2]],3:[[1,2],[3,2],[5,2]],4:[[1,1],[1,3],[5,1],[5,3]],5:[[1,1],[1,3],[3,2],[5,1],[5,3]],6:[[1,1],[1,3],[3,1],[3,3],[5,1],[5,3]],7:[[1,1],[1,3],[2,2],[3,1],[3,3],[5,1],[5,3]],8:[[1,1],[1,3],[2,2],[3,1],[3,3],[4,2],[5,1],[5,3]],9:[[1,1],[1,3],[2,1],[2,3],[3,2],[4,1],[4,3],[5,1],[5,3]],10:[[1,1],[1,3],[2,1],[2,3],[3,1],[3,3],[4,1],[4,3],[5,1],[5,3]]};
 const marks=layouts[n].map(([row,col])=>'<span class="pip'+(row>=4?' inverted':'')+'" style="grid-row:'+row+';grid-column:'+col+'">'+card.suit+'</span>');
 return '<div class="pip-field">'+marks.join('')+'</div>';
}
function courtArt(card){
 return '<div class="court-art '+(RED.has(card.suit)?'royal-red':'royal-black')+'"><span class="royal-rule"></span><span class="royal-suit">'+card.suit+'</span><span class="royal-rank">'+card.rank+'</span><span class="royal-rule"></span></div>';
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