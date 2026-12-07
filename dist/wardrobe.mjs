import {OUTFITS,outfitById,money} from './economy.mjs';
import {canvasRenderer} from './canvas-renderer.js';
import {makeStreetDriver} from './street-driver.mjs';

export function buildWardrobe(T,economy,onChange){
 const q=id=>document.getElementById(id),dialog=q('wardrobe'),items=q('outfit-list'),view=q('outfit-view');
 const cash=q('fitting-cash'),title=q('outfit-name'),desc=q('outfit-description'),price=q('outfit-price');
 const status=q('outfit-status'),buy=q('outfit-purchase');
 let selected=economy.wallet.equipped,angle=.29;
 let draw=()=>{};
 function noPreview(){
  draw=()=>{};view.textContent='3D preview unavailable. You can still buy and wear outfits.';
  q('outfit-rotate').hidden=true;
 }
 try{
  const preview=canvasRenderer(T);
  const scene=new T.Scene();scene.background=new T.Color(0x2e4548);
  const camera=new T.PerspectiveCamera(36,1,.1,20),model=makeStreetDriver(T);
  scene.add(model.root);
  const platform=new T.Mesh(new T.CylinderGeometry(.56,.62,.12,28),new T.MeshStandardMaterial({color:0x928676}));
  platform.position.y=-.066;scene.add(platform);
  const canvas=preview.domElement;canvas.setAttribute('aria-hidden','true');view.replaceChildren(canvas);
  draw=()=>{
   try{
    if(!dialog.open)return;
    const width=view.clientWidth,height=view.clientHeight;if(!width||!height)return;
    preview.setSize(Math.round(width),Math.round(height));
    camera.aspect=width/height;
    const distance=Math.max(3.52,2.2/camera.aspect);
    camera.position.set(Math.sin(angle)*distance,1.46,-Math.cos(angle)*distance);
    camera.lookAt(0,.93,0);camera.updateProjectionMatrix();
    model.dress(selected);model.pose(.20,{mode:'foot'});
    preview.render(scene,camera);
   }catch{noPreview();}
  };
  if(typeof ResizeObserver!=='undefined')new ResizeObserver(()=>draw()).observe(view);
 }catch{noPreview();}
 const labels=new Map();
 for(const o of OUTFITS){
  const button=document.createElement('button');button.type='button';
  button.className='outfit-option';
  const swatch=document.createElement('span');swatch.className='outfit-swatch';swatch.setAttribute('aria-hidden','true');
  for(const [key,color] of [['--primary',o.top],['--pants',o.pants],['--trim',o.accent]])swatch.style.setProperty(key,'#'+color.toString(16).padStart(6,'0'));
  const label=document.createElement('span');label.textContent=o.name;
  const tag=document.createElement('small');
  button.append(swatch,label,tag);items.append(button);labels.set(o.id,{button,tag});
  button.onclick=()=>{selected=o.id;angle=.29;status.textContent='';update();};
 }
 function update(){
  const o=outfitById(selected),{wallet}=economy,owned=wallet.owned.includes(o.id),worn=wallet.equipped===o.id;
  for(const candidate of OUTFITS){
   const {button,tag}=labels.get(candidate.id);
   tag.textContent=wallet.equipped===candidate.id?'Wearing':wallet.owned.includes(candidate.id)?'Owned':money(candidate.price);
   button.setAttribute('aria-pressed',String(candidate.id===selected));
  }
  cash.textContent=money(wallet.cash);title.textContent=o.name;desc.textContent=o.desc;
  price.textContent=worn?'Equipped':owned?'Owned · no charge':money(o.price);
  buy.textContent=worn?'Currently wearing':owned?'Wear outfit':wallet.cash<o.price?'Not enough cash':'Buy & wear · '+money(o.price);
  buy.disabled=worn||(!owned&&wallet.cash<o.price);
  draw();
 }
 buy.onclick=()=>{
  const o=outfitById(selected),owned=economy.wallet.owned.includes(selected);
  if(owned&&economy.wear(selected))status.textContent=o.name+' equipped. No charge.';
  else if(economy.buy(selected)==='bought')status.textContent='Bought '+o.name+' for '+money(o.price)+'.';
  else status.textContent='Not enough game cash.';
  onChange();update();
 };
 q('wardrobe-close').onclick=()=>dialog.close();
 q('outfit-rotate').onclick=()=>{angle=(angle+Math.PI*.5)%(2*Math.PI);draw();};
 dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});

 return {open(){
  const w=economy.wallet;selected=OUTFITS.find(o=>!w.owned.includes(o.id)&&o.price<=w.cash)?.id??w.equipped;angle=.29;status.textContent='';
  if(!dialog.open)dialog.showModal();
  update();labels.get(selected).button.focus({preventScroll:true});
 },dialog};
}
