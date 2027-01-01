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
  const map={1:[[50,50]],2:[[50,9],[50,91]],3:[[50,9],[50,50],[50,91]],4:[[27,9],[73,9],[27,91],[73,91]],5:[[27,9],[73,9],[50,50],[27,91],[73,91]],6:[[27,9],[73,9],[27,50],[73,50],[27,91],[73,91]],7:[[27,9],[73,9],[27,50],[73,50],[50,30],[27,91],[73,91]],8:[[27,9],[73,9],[27,34],[73,34],[27,66],[73,66],[27,91],[73,91]],9:[[27,9],[73,9],[27,30],[73,30],[50,50],[27,70],[73,70],[27,91],[73,91]],10:[[27,9],[73,9],[50,23],[27,36],[73,36],[27,64],[73,64],[50,77],[27,91],[73,91]]};
  const corner=bottom=>{const e=document.createElement('span');e.className='corner'+(bottom?' bottom':'');const r=document.createElement('span');r.className='rank';r.textContent=card.name;const s=document.createElement('span');s.className='suit';s.textContent=card.suit;e.append(r,s);return e};
  el.append(corner(false));const face=document.createElement('span');face.className='card-face';
  if(card.rank<=10){face.classList.add('pips');map[card.rank].forEach(([x,y],i)=>{const p=document.createElement('span');p.className='pip';p.style.left=x+'%';p.style.top=y+'%';p.textContent=card.suit;if(i%2)p.style.transform='translate(-50%,-50%) rotate(180deg)';face.append(p)})}
  else{
   face.classList.add('court');const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 100 150');svg.setAttribute('class','court-art');svg.setAttribute('aria-hidden','true');
   const ink=card.red?'#a92331':'#202b35',gold='#c49a45',blue='#315b83',skin='#e9b98e';
   const portrait='<path d="M20 48L29 23L42 30L50 22L58 30L71 23L80 48L72 60H28Z" fill="'+gold+'" stroke="'+ink+'" stroke-width="1.5"/><path d="M28 55Q50 43 72 55L69 82Q50 96 31 82Z" fill="'+skin+'" stroke="'+ink+'" stroke-width="1.5"/><path d="M28 57Q18 43 28 34L41 42L50 35L59 42L72 34Q82 45 72 58L66 48L58 54L50 45L42 54L34 48Z" fill="'+ink+'"/><path d="M35 67L44 66M56 66L65 67" stroke="'+ink+'" stroke-width="2"/><circle cx="40" cy="69" r="2" fill="'+ink+'"/><circle cx="60" cy="69" r="2" fill="'+ink+'"/><path d="M47 75L53 75L50 80Z" fill="'+skin+'" stroke="'+ink+'"/><path d="M42 85Q50 89 58 85" fill="none" stroke="'+ink+'" stroke-width="1.5"/><path d="M28 89L50 81L72 89L83 137H17Z" fill="'+blue+'" stroke="'+ink+'" stroke-width="1.5"/><path d="M50 83V137M28 95L43 113L50 100L57 113L72 95" fill="none" stroke="'+gold+'" stroke-width="2"/><path d="M14 18L50 7L86 18L76 29L50 21L24 29Z" fill="'+gold+'" stroke="'+ink+'" stroke-width="1.5"/><path d="M50 7V1M44 11L38 3M56 11L62 3" stroke="'+ink+'" stroke-width="2"/>';
   svg.innerHTML='<rect x="2" y="2" width="96" height="146" rx="4" fill="#fffdf6" stroke="'+gold+'" stroke-width="1.5"/><path d="M7 7H93V143H7Z" fill="none" stroke="'+ink+'" stroke-width=".8"/><path d="M50 7V143" stroke="'+gold+'" stroke-dasharray="2 2"/><g>'+portrait+'</g><g transform="rotate(180 50 75)">'+portrait+'</g><text x="50" y="132" text-anchor="middle" font-size="12" fill="'+ink+'">'+card.suit+'</text>';
   face.append(svg);
  }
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
