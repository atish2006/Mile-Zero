// An arcade timing game: only illuminated abstract boards can be activated.
export const ROUND_LENGTH=9;
const ROUTE=[1,3,0,2,3,1,2,0,3,0,1,2];
export const createRange=item=>({item,turn:0,hits:0,score:0,lastHit:false});
export const activeBoard=state=>state.turn<ROUND_LENGTH?ROUTE[(state.turn+(state.item.points-100)/50)%ROUTE.length]:-1;
export function pulseBoard(state,index){
 if(activeBoard(state)<0||!Number.isInteger(index)||index<0||index>3)return null;
 state.lastHit=index===activeBoard(state);
 state.turn+=1;
 if(state.lastHit){state.hits+=1;state.score+=state.item.points;}
 return state.lastHit;
}
export function mountFluxRange(){
 const q=id=>document.getElementById(id),dialog=q('flux-range'),status=q('range-status'),board=[...dialog.querySelectorAll('[data-board]')];
 let state=null;
 function render(){
  const active=activeBoard(state);
  board.forEach((b,i)=>{
   b.disabled=active<0;b.classList.toggle('active',i===active);
   b.setAttribute('aria-label','Target '+(i+1)+(i===active?' lit':''));
  });
  q('range-score').textContent=String(state.score);
  q('range-left').textContent=String(ROUND_LENGTH-state.turn);
  q('range-again').hidden=active>=0;
 }
 function play(index){
  if(!dialog.open||!state)return;
  const hit=pulseBoard(state,index);if(hit===null)return;
  const done=state.turn===ROUND_LENGTH;
  status.textContent=(hit?'Hit! +'+state.item.points:'Miss. Follow the lit target.')+(done?' Round complete: '+state.hits+' of '+ROUND_LENGTH+' hits.':'');
  const pulse=q('range-pulse');pulse.classList.remove('fired');void pulse.offsetWidth;pulse.classList.add('fired');
  render();if(done)q('range-again').focus();
 }
 function reset(){
  state=createRange(state.item);status.textContent='Click a lit target, or press its number.';render();
 }
 q('range-again').onclick=reset;
 q('close-flux-range').onclick=()=>dialog.close();
 board.forEach((b,i)=>{b.onclick=()=>play(i);});
 dialog.addEventListener('keydown',e=>{
  if(!e.repeat&&/^[1-4]$/.test(e.key)){e.preventDefault();play(Number(e.key)-1);}
 });
 return {dialog,open(item){
  state=createRange(item);
  dialog.style.setProperty('--range-charge',item.color);
  q('range-equipped').textContent=item.name+' equipped';reset();
  if(!dialog.open)dialog.showModal();
 }};
}
