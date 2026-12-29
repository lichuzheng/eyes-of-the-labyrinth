function getAsset(name){return window.catalog.files[name]}
(()=>{
const get=q=>document.querySelector(q),box=get('#exhibit'),screen=get('#xFrame'),slots=get('#xStrip'),tools=get('#vTools');
const lists=window.catalog.lists;
const labels={flat:'平面',film:'视频',solid:'建模'};
const doors=Array.from(document.querySelectorAll('#workDoors button'));
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const still=id=>getAsset(id+'.pic');
const digits=n=>String(n).padStart(2,'0');
const selected={flat:0,film:0,solid:0};
let kind='flat',index=0,cleanup=()=>{},timer=null,activeDoor=null,hover=null,posterStop=()=>{},nextKind=0;
function img(id,tiny=false){
 const el=new Image();el.alt='';el.src=tiny?getAsset(id+'.tiny'):still(id);el.draggable=false;return el
}
function visible(){return document.body.dataset.scene==='7'&&!box.open&&!document.hidden&&!get('#index').open}
function poster(door){
 const key=door.dataset.kind,id=lists[key][selected[key]],stage=door.querySelector('.portalImage');
 const el=img(id,true);
 if(key==='solid')el.className='sculpture'+(['m0','m2','m6'].includes(id)?' vertical':'');
 if(id==='encore')el.className='white';
 if(id==='moon')el.style.objectPosition='50% 64%';
 const prior=stage.querySelector('img');
 stage.append(el);
 const reveal=()=>{if(el!==stage.querySelector('img:last-of-type'))return;el.classList.add('shown');if(prior){prior.classList.remove('shown');setTimeout(()=>prior.remove(),670)}};
 if(el.complete)reveal();else el.onload=reveal;
}
function stopHover(){posterStop();posterStop=()=>{};hover=null}
function hint(door){
 if(!visible()||reduce.matches||hover===door)return;
 stopHover();hover=door;
 const key=door.dataset.kind,stage=door.querySelector('.portalImage'),id=lists[key][selected[key]];
 if(key==='film'){
  const v=document.createElement('video');v.muted=true;v.playsInline=true;v.loop=true;v.src=getAsset(id+'.mp4');
  if(id==='encore')v.className='white';
  stage.append(v);v.play().then(()=>v.classList.add('shown')).catch(()=>{});
  posterStop=()=>{v.pause();v.removeAttribute('src');v.load();v.remove()};
 }else if(key==='flat'){
  const t=setInterval(()=>{selected.flat=(selected.flat+1)%lists.flat.length;poster(door)},1800);
  posterStop=()=>clearInterval(t)
 }else{
  const atlas=new Image(),c=document.createElement('canvas'),ctx=c.getContext('2d');
  const small=id.startsWith('m'),w=small?512:id==='boat'?800:360,h=small?400:id==='boat'?560:640;
  let j=0,t;c.width=w;c.height=h;c.className='sculpture';const prev=stage.querySelector('img:last-of-type');
  function draw(){ctx.clearRect(0,0,w,h);ctx.drawImage(atlas,j%6*w,Math.floor(j/6)*h,w,h,0,0,w,h);j=(j+1)%(small?18:36)}
  atlas.onload=()=>{if(hover!==door)return;stage.append(c);draw();prev.style.opacity='0';c.classList.add('shown');t=setInterval(draw,small?155:95)};
  atlas.src=getAsset(id+'-spin.webp');posterStop=()=>{clearInterval(t);atlas.onload=null;c.remove();prev.style.opacity=''}
 }
}
function refresh(){
 clearInterval(timer);
 if(!visible()){stopHover();return}
 for(const d of doors)if(!d.querySelector('img'))poster(d);
 if(reduce.matches)return;
 timer=setInterval(()=>{
  if(hover||!visible())return;
  const d=doors[nextKind++%doors.length],k=d.dataset.kind;
  selected[k]=(selected[k]+1)%lists[k].length;poster(d)
 },3600)
}
function tool(text,action){
 const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=action;tools.append(b);return b
}
function clear(){cleanup();cleanup=()=>{};screen.replaceChildren();tools.replaceChildren()}
function drawPrint(id){
 const el=img(id);screen.append(el);let zoom=1,x=0,y=0,start=null;
 const fit=tool('缩小',()=>draw(zoom/1.35));
 tool('还原',()=>draw(1));tool('放大',()=>draw(zoom*1.35));
 function draw(q){
  zoom=Math.min(5,Math.max(1,q));
  const r=Math.min(screen.clientWidth/el.naturalWidth,screen.clientHeight/el.naturalHeight);
  const clamp=(a,m)=>Math.min(Math.max(0,m),Math.max(-Math.max(0,m),a));
  x=clamp(x,(el.naturalWidth*r*zoom-screen.clientWidth)/2)||0;y=clamp(y,(el.naturalHeight*r*zoom-screen.clientHeight)/2)||0;
  el.style.transform='translate('+x+'px,'+y+'px) scale('+zoom+')';el.classList.toggle('zoomed',zoom>1)
 }
 el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);start=[e.clientX,e.clientY,x,y]};
 el.onpointermove=e=>{if(!start||zoom===1)return;x=start[2]+e.clientX-start[0];y=start[3]+e.clientY-start[1];draw(zoom)};
 el.onpointercancel=()=>start=null;
 el.onpointerup=e=>{
  if(!start)return;const dx=e.clientX-start[0],dy=e.clientY-start[1];start=null;
  if(Math.hypot(dx,dy)<7)draw(zoom>1?1:2);
  else if(zoom===1&&Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy))change(dx<0?1:-1)
 };
 screen.onwheel=e=>{e.preventDefault();draw(zoom*Math.exp(-e.deltaY*.0016))};
 const resize=()=>draw(zoom);addEventListener('resize',resize);
 cleanup=()=>{removeEventListener('resize',resize);screen.onwheel=null}
}
let stripDrag=null,avoidClick=false;
function fitStrip(){
 if(!box.open)return;
 const canScroll=slots.scrollWidth>slots.clientWidth+1;
 slots.classList.toggle('canDrag',canScroll);
 const b=slots.children[index];
 if(canScroll&&b){
  const target=b.getBoundingClientRect(),row=slots.getBoundingClientRect();
  slots.scrollLeft+=target.left-row.left+(target.width-row.width)/2
 }
}
function releaseStrip(){
 const d=stripDrag;stripDrag=null;
 slots.classList.remove('dragging');
 if(d&&slots.hasPointerCapture?.(d.id))slots.releasePointerCapture(d.id)
}
slots.addEventListener('pointerdown',e=>{
 if(e.isPrimary===false||e.button!==0)return;
 avoidClick=false;
 if(e.pointerType==='touch'||slots.scrollWidth<=slots.clientWidth)return;
 if(e.clientY>=slots.getBoundingClientRect().top+slots.clientHeight)return;
 stripDrag={id:e.pointerId,x:e.clientX,scroll:slots.scrollLeft}
});
slots.addEventListener('pointermove',e=>{
 const d=stripDrag;
 if(!d||d.id!==e.pointerId)return;
 if(!(e.buttons&1)){releaseStrip();return}
 const dx=e.clientX-d.x;
 if(!avoidClick&&Math.abs(dx)<4)return;
 if(!avoidClick){
  avoidClick=true;
  slots.setPointerCapture(e.pointerId);
  slots.classList.add('dragging')
 }
 e.preventDefault();slots.scrollLeft=d.scroll-dx
});
for(const name of ['pointerup','pointercancel','lostpointercapture','pointerleave']){
 slots.addEventListener(name,e=>{
  if(stripDrag?.id!==e.pointerId)return;
  if(name==='pointerleave'&&slots.hasPointerCapture(e.pointerId))return;
  releaseStrip()
 })
}
slots.addEventListener('click',e=>{
 if(avoidClick&&e.detail!==0){e.stopImmediatePropagation();e.preventDefault()}
 avoidClick=false
},true);
slots.addEventListener('wheel',e=>{
 if(e.ctrlKey||slots.scrollWidth<=slots.clientWidth)return;
 const amount=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
 slots.scrollLeft+=amount*(e.deltaMode===1?20:e.deltaMode===2?slots.clientWidth:1);
 e.preventDefault();e.stopPropagation()
},{passive:false});
addEventListener('blur',releaseStrip);
addEventListener('resize',fitStrip);
function show(){
 clear();
 const list=lists[kind],id=list[index];selected[kind]=index;
 get('#xNumber').textContent=digits(index+1)+' / '+digits(list.length);
 get('#medium').textContent=labels[kind];box.dataset.type=kind;
 Array.from(slots.children).forEach((el,j)=>j===index?el.setAttribute('aria-current','true'):el.removeAttribute('aria-current'));
 fitStrip();
 if(kind==='flat')drawPrint(id);
 if(kind==='film'){
  const v=document.createElement('video');
  v.controls=true;v.playsInline=true;v.poster=still(id);v.src=getAsset(id+'.mp4');v.preload='auto';screen.append(v);v.play().catch(()=>{});
  tool('重播',()=>{v.currentTime=0;v.play().catch(()=>{})});
  const repeat=tool('循环',()=>{v.loop=!v.loop;repeat.setAttribute('aria-pressed',String(v.loop))});repeat.setAttribute('aria-pressed','false');
  cleanup=()=>{v.pause();v.removeAttribute('src');v.load()}
 }
 if(kind==='solid'){
  const image=img(id);screen.append(image);
  cleanup=window.exhibitModel({id,holder:screen,ctrl:tool,image,reduced:reduce.matches})
 }
}
function change(dir){index=(index+dir+lists[kind].length)%lists[kind].length;show()}
function enter(door){
 if(box.open||document.body.classList.contains('busy'))return;
 stopHover();clearInterval(timer);activeDoor=door;kind=door.dataset.kind;index=selected[kind];slots.replaceChildren();
 for(const [j,id] of lists[kind].entries()){
  const b=document.createElement('button');b.type='button';b.dataset.work=id;b.setAttribute('aria-label',labels[kind]+' '+(j+1));b.append(img(id,true));b.onclick=()=>{if(index!==j){index=j;show()}};
  slots.append(b)
 }
 box.showModal();get('#xReturn').focus({preventScroll:true});show()
}
for(const door of doors){
 door.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')hint(door)});
 door.addEventListener('pointerleave',()=>{if(hover===door)stopHover()});
 door.onclick=()=>enter(door)
}
get('#xReturn').onclick=()=>box.close();
get('#xPrev').onclick=()=>change(-1);get('#xNext').onclick=()=>change(1);
box.addEventListener('close',()=>{
 releaseStrip();avoidClick=false;clear();stopHover();slots.replaceChildren();
 if(activeDoor){poster(activeDoor);activeDoor.focus({preventScroll:true})}
 refresh();window.dispatchEvent(new Event('workreturn'))
});
box.addEventListener('keydown',e=>{
 e.stopPropagation();
 if(e.target.tagName==='VIDEO'||e.target.tagName==='CANVAS')return;
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();change(e.key==='ArrowLeft'?-1:1)}
});
box.addEventListener('wheel',e=>e.stopPropagation(),{passive:true});
document.addEventListener('visibilitychange',()=>{refresh();if(document.hidden)screen.querySelector('video')?.pause()});
new MutationObserver(refresh).observe(document.body,{attributes:true,attributeFilter:['data-scene']});
new MutationObserver(refresh).observe(get('#index'),{attributes:true,attributeFilter:['open']});
refresh();
})();
