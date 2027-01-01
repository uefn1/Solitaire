(()=>{
const suits=['♠','♥','♦','♣'],names=['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
let stock=[],waste=[],foundations=[[],[],[],[]],columns=Array.from({length:7},()=>[]),selected=null,moves=0,history=[],toastTimer;
const $=id=>document.getElementById(id),red=s=>s==='♥'||s==='♦';
function deck(){return suits.flatMap((s,si)=>names.map((n,v)=>({suit:s,rank:v+1,name:n,red:red(s),id:si*13+v,up:false})))}
function snapshot(){return JSON.stringify({stock,waste,foundations,columns,moves})}
function save(){history.push(snapshot());if(history.length>150)history.shift()}
function restore(s){const x=JSON.parse(s);({stock,waste,foundations,columns,moves}=x);selected=null;render()}
function notify(t){const el=$('toast');el.textContent=t;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),1700)}
function start(){let d=deck();for(let i=d.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[d[i],d[j]]=[d[j],d[i]]}stock=d;waste=[];foundations=[[],[],[],[]];columns=Array.from({length:7},()=>[]);for(let c=0;c<7;c++){for(let k=0;k<=c;k++){const card=stock.pop();card.up=k===c;columns[c].push(card)}}moves=0;history=[];selected=null;render()}
function cardNode(card,where,index){
 const el=document.createElement('button');el.type='button';el.className='card'+(card.red?' red':'')+(card.up?'':' back');el.setAttribute('aria-label',card.up?card.name+card.suit:'伏せたカード');
 if(card.up){
  const pipMap={1:[[50,50]],2:[[50,8],[50,92]],3:[[50,8],[50,50],[50,92]],4:[[25,8],[75,8],[25,92],[75,92]],5:[[25,8],[75,8],[50,50],[25,92],[75,92]],6:[[25,8],[75,8],[25,50],[75,50],[25,92],[75,92]],7:[[25,8],[75,8],[25,50],[75,50],[50,29],[25,92],[75,92]],8:[[25,8],[75,8],[25,35],[75,35],[25,65],[75,65],[25,92],[75,92]],9:[[25,8],[75,8],[25,29],[75,29],[50,50],[25,71],[75,71],[25,92],[75,92]],10:[[25,8],[75,8],[50,23],[25,35],[75,35],[25,65],[75,65],[50,77],[25,92],[75,92]]};
  const corner=bottom=>{const c=document.createElement('span');c.className='corner'+(bottom?' bottom':'');const rank=document.createElement('span');rank.className='rank';rank.textContent=card.name;const suit=document.createElement('span');suit.className='suit';suit.textContent=card.suit;c.append(rank,suit);return c};
  el.append(corner(false));
  const face=document.createElement('span');face.className='card-face';
  if(card.rank<=10){face.classList.add('pips');pipMap[card.rank].forEach(([x,y])=>{const pip=document.createElement('span');pip.className='pip';pip.style.left=x+'%';pip.style.top=y+'%';pip.textContent=card.suit;face.append(pip)})}
  else{face.classList.add('face-card');const ornament=document.createElement('span');ornament.className='face-ornament';ornament.textContent=card.suit;const letter=document.createElement('span');letter.className='face-letter';letter.textContent=card.name;face.append(ornament,letter,ornament.cloneNode(true))}
  el.append(face,corner(true));
 }
 el.addEventListener('click',e=>{e.stopPropagation();onCard(where,index)});return el
}
function render(){const st=$('stock');st.innerHTML='';if(stock.length){const b=cardNode({up:false},'stock',0);st.append(b)}else st.innerHTML='<span class="empty-mark">↻</span>';const wa=$('waste');wa.innerHTML='';if(waste.length)wa.append(cardNode(waste[waste.length-1],'waste',waste.length-1));for(let i=0;i<4;i++){const f=$('foundation'+i);f.innerHTML='';if(foundations[i].length)f.append(cardNode(foundations[i][foundations[i].length-1],'foundation'+i,foundations[i].length-1));else f.innerHTML='<span class="empty-mark">A</span>'}
document.querySelectorAll('.column').forEach((el,i)=>{el.innerHTML='';const col=columns[i];if(!col.length)el.innerHTML='<span class="empty-mark">K</span>';col.forEach((card,j)=>{const n=cardNode(card,'column'+i,j);n.style.top=(j* (card.up?27:13))+'px';n.style.zIndex=j+1;if(selected&&selected.where==='column'+i&&j>=selected.index)n.classList.add('selected');el.append(n)})});
$('moves').textContent=moves;$('remaining').textContent=stock.length;$('state').textContent=foundations.every(f=>f.length===13)?'クリア！':'プレイ中';$('undo').disabled=!history.length}
function onCard(where,index){if(where==='stock')return;if(where.startsWith('foundation')){const f=+where.slice(-1);if(selected){moveToFoundation(f);return}if(foundations[f].length){selected={where,index:foundations[f].length-1};render()}return}
const pile=where==='waste'?waste:columns[+where.slice(-1)];const card=pile[index];if(!card.up)return;
if(selected){if(selected.where===where&&selected.index===index){selected=null;render();return}if(tryMove(where)){return}}
if(where==='waste'||where.startsWith('column')){if(where.startsWith('column')&&index<columns[+where.slice(-1)].length-1){selected={where,index};render();return}selected={where,index};render()}}
function selectedCards(){if(!selected)return[];if(selected.where==='waste')return waste.slice(-1);if(selected.where.startsWith('column'))return columns[+selected.where.slice(-1)].slice(selected.index);if(selected.where.startsWith('foundation'))return foundations[+selected.where.slice(-1)].slice(-1);return[]}
function removeSelected(){let arr;if(selected.where==='waste')arr=waste;else if(selected.where.startsWith('column'))arr=columns[+selected.where.slice(-1)];else arr=foundations[+selected.where.slice(-1)];const out=arr.splice(selected.where==='waste'?arr.length-1:selected.index);if(selected.where.startsWith('column')&&arr.length)arr[arr.length-1].up=true;return out}
function validTableau(cards,dest){if(!cards.length)return false;const top=dest[dest.length-1];return top?top.up&&top.rank===cards[0].rank+1&&top.red!==cards[0].red:cards[0].rank===13}
function tryMove(where){if(!selected)return false;if(where==='waste'||where===selected.where)return false;let dest;if(where.startsWith('column')){const i=+where.slice(-1);dest=columns[i];const cards=selectedCards();if(!validTableau(cards,dest))return false;save();dest.push(...removeSelected());moves++;selected=null;render();return true}if(where.startsWith('foundation'))return moveToFoundation(+where.slice(-1));return false}
function moveToFoundation(i){if(!selected)return false;const cards=selectedCards();if(cards.length!==1)return false;const card=cards[0],top=foundations[i].at(-1);if(top?(card.suit!==top.suit||card.rank!==top.rank+1):card.rank!==1)return false;save();foundations[i].push(...removeSelected());moves++;selected=null;render();return true}
function draw(){if(stock.length){save();const c=stock.pop();c.up=true;waste.push(c);moves++}else if(waste.length){save();stock=waste.reverse();waste=[];stock.forEach(c=>c.up=false);moves++}selected=null;render()}
$('stock').addEventListener('click',draw);$('stock').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();draw()}});
document.querySelectorAll('.foundation').forEach(el=>el.addEventListener('click',()=>{if(selected)moveToFoundation(+el.dataset.foundation)}));
document.querySelectorAll('.column').forEach(el=>el.addEventListener('click',()=>{if(selected)tryMove('column'+el.dataset.column)}));
$('undo').addEventListener('click',()=>{if(history.length)restore(history.pop())});
$('new').addEventListener('click',()=>{start();notify('新しいゲームを開始しました')});
start();
})();
