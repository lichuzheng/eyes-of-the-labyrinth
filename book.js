'use strict';
(()=>{
const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
const root=document.body,book=$('#book'),pages=all('.page'),step=$('#step'),menu=$('#index'),map=$('#map');
const names=['The Eye','The Labyrinth','The Voices','The Self','Works','The Pursuit','The Undefined','Contact'];
const chinese=['睁眼','解构世界','解构他人','解构自我','作品','寻求自由','不可定义','联系我'];
const start=[0,1,2,5,7,8,10,11],slug=['eye','labyrinth','voices','balance','language','self','soul','works','pursuit','horizon','undefined','contact'];
const group=k=>start.filter(x=>x<=k).length-1;
const number=k=>String(k).padStart(2,'0');
const clamp=v=>Math.min(1,Math.max(0,v)),smooth=t=>clamp(t)**2*(3-2*clamp(t));
const initial=Math.max(0,slug.indexOf(location.hash.slice(1)));
let prior=0,copyTimer=0,verse=-1;
let current=initial,active=-1,move=null,busy=false,queue=null;
const pref=matchMedia('(prefers-reduced-motion: reduce)');
let reduce=pref.matches;
const aim={x:.5,y:.5},cursor=$('#cursor');
let touch=null,wheel=0,wheelLast=-1000,drifting=0;
function labyrinth(){
 let html='';
 for(let i=0;i<15;i++){
  let r=37+i*14.4,n=i%3+3;
  let s='<g class="ring" fill="none" stroke="currentColor" stroke-width="3.6">';
  for(let l=0;l<n;l++){
    let th=l*2*Math.PI/n+i*.62,a=th+.135,b=th+Math.PI*2/n-.018;
    const point=(rad,z)=>[rad*Math.cos(z),rad*Math.sin(z)].join(' ');
    s+='<path d="M '+point(r,a)+' A '+r+' '+r+' 0 0 1 '+point(r,b)+(i>0&&(i+l)%2?' L '+point(r-14.4,b):'')+'"/>';
  }
  html+=s+'</g>'
 }
 map.innerHTML=html+'<path d="M-31 0 Q0 -28 31 0 Q0 28 -31 0" fill="currentColor"/><circle r="9" fill="#fae4be"/><circle r="5.5" fill="#dc331c"/><path d="M0 0C48 8 90 -91 168 -46S226 10 290 10" stroke="#e0361c" stroke-width="3" fill="none"/>';
}
labyrinth();
function turn(i){all('.ring').forEach((ring,j)=>ring.style.transform='rotate('+(i*.28*(j%2?1:-1)+j*.19)+'rad)')}
for(let [i,name] of names.entries()){
 let dot=document.createElement('button'),b=document.createElement('button');
 dot.type=b.type='button';dot.title=name+' · '+chinese[i];dot.setAttribute('aria-label',dot.title);
 b.innerHTML='<span>'+number(i)+'</span><b>'+name+'</b><em>'+chinese[i]+'</em>';
 b.onpointerenter=b.onfocus=()=>turn(i);
 dot.onclick=b.onclick=()=>{closeMenu();jump(start[i],true)};
 $('#rail').append(dot);$('#entries').append(b)
}
function closeMenu(){if(menu.open)menu.close()}
function showMenu(){
 if(menu.open){closeMenu();return}
 touch=null;releaseAim();menu.scrollTop=0;
 root.classList.remove('tracing');menu.showModal();$('#showIndex').setAttribute('aria-expanded','true');turn(group(current));stopMotion()
}
menu.onclose=()=>{
 $('#showIndex').setAttribute('aria-expanded','false');
 wheel=0;wake()
};
$('#home').onclick=()=>jump(0,true);
$('#showIndex').onclick=$('#chapter').onclick=showMenu;
$('#closeIndex').onclick=closeMenu;
$('#showWorks').onclick=()=>jump(7,true);
$('#showContact').onclick=()=>{if(current===11)jump(prior,true);else jump(11,true)};
for(const btn of all('button.copy')){
 btn.onclick=async(event)=>{
  event.preventDefault();event.stopPropagation();
  const text=btn.dataset.copy;
  const status=$('#feedback');
  let copied=false;
  try{
    await navigator.clipboard.writeText(text);copied=true;
  }catch{
   const field=document.createElement('textarea');
   field.value=text;field.readOnly=true;
   field.style.cssText='position:fixed;top:0;left:0;opacity:0';
   root.append(field);field.select();field.setSelectionRange(0,text.length);
   try{copied=document.execCommand('copy')}catch{}
   field.remove();btn.focus({preventScroll:true});
  }
  status.textContent=copied?(text.includes('@')?'已复制邮箱地址':'已复制电话号码'):'请选中联系方式复制';
  clearTimeout(copyTimer);copyTimer=setTimeout(()=>status.textContent='',2300)
 }
}
step.onclick=()=>advance(1);
$('#prev').onclick=()=>advance(-1);
const narrative=['红色阶梯尽头，一只巨眼注视着孤独的人。','红梯横跨环形迷宫。','一个人对着红墙上的巨耳说话。','一个眼睛为头颅的人在两张嘴之间行走。','一根铁丝从唇间牵向飞鸟。','红线从头颅的迷宫中伸出。','一朵云飘出头颅上的窗。','作品。','一把倒置的雨伞载着一个人漂过海面。','一个人掀开天空，露出另一轮太阳。','门已打开，笼中只有一朵云。地上有一只鸟的影子。','联系李楚峥，可以直接写邮件或致电。'];
function page(k){
 if(active===k)return;
 active=k;
 const n=group(k);root.dataset.scene=k;
 $('#prev').setAttribute('aria-label',k===11?'回到之前的画面':'上一幕');
 root.classList.remove('tracing');
 $('#feedback').textContent='';
 $('#showContact').textContent=k===11?'Back':'Contact';
 $('#showContact').setAttribute('aria-label',k===11?'回到之前的场景':'Contact 联系李楚峥');
 $('#showContact').setAttribute('aria-expanded',String(k===11));
 pages.forEach((el,i)=>{el.classList.toggle('active',i===k);el.setAttribute('aria-hidden',String(i!==k))});
 $('#chapter .no').textContent=number(n);$('#chapter .name').textContent=names[n];$('#chapter .cn').textContent=chinese[n];
 $('#chapter').setAttribute('aria-label',chinese[n]+'，打开章节目录');
 step.querySelector('span').textContent=k===0?'Scroll':k===10?'Contact':k===11?'Begin again':'Continue';
 step.setAttribute('aria-label',k===0?'滚动进入':k===10?'联系李楚峥':k===11?'重新睁眼':'下一幕');
 for(let area of ['#entries','#rail'])all(area+' button').forEach((b,i)=>i===n?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current'));
 $('#readout').textContent=chinese[n]+'。'+narrative[k];
 reflect(k)
}

// A new sheet is decoded while the visitor reads the previous one.
// Scene zero is a complete visible photograph even before this script runs.
const sheets=all('.sheet'),echo=$('#afterwords');
const decoded=new Map();
const sky=$('.wind'),iris=$('.iris'),tight=$('#tight'),actor=$('.actor'),head=$('.head'),thread=$('#thread'),cloud=$('.freeCloud'),cord=$('#cord'),sun=$('.sun');
let schedules=[],animations=[],ongoing=0,bounds=null;
let record=0,armTimer=0;
function prime(k){
 if(!sheets[k])return Promise.resolve();
 if(decoded.has(k))return decoded.get(k);
 const source=k===11?pages[k]:sheets[k];
 const wait=Promise.all(Array.from(source.querySelectorAll('img'),img=>{
   if(img.dataset.plate&&!img.hasAttribute('src'))img.src=img.dataset.plate;
   if(typeof img.decode==='function')return img.decode().catch(()=>null);
   if(img.complete)return null;
   return new Promise(done=>{img.addEventListener('load',done,{once:true});img.addEventListener('error',done,{once:true})})
 })).then(()=>{
  if(k===0&&Array.from(sheets[0].querySelectorAll('.gaze img')).every(img=>img.naturalWidth>0))sheets[0].classList.add('animated')
 }).catch(()=>{});
 decoded.set(k,wait);return wait
}
function later(cb,ms){schedules.push(setTimeout(cb,ms))}
function doneTimers(){
 schedules.forEach(clearTimeout);schedules=[];
 animations.forEach(a=>a.cancel());animations=[];
 $('#soundWave').style.opacity='0'
}
function fx(target,frames,duration,delay=0,easing='cubic-bezier(.28,.05,.2,1)'){
 if(reduce||!target.animate)return;
 try{animations.push(target.animate(frames,{duration,delay,easing,fill:'both'}))}catch{}
}
// Each line is an actual stop in the reading order, before the cage opens.
// No timeout or animation-completion event can turn the page.
const thoughts=[
 ['I have deconstructed the world.','我解构了世界。'],
 ['I have deconstructed my soul.','我解构了自己的灵魂。'],
 ['But freedom cannot be deconstructed.','然而，自由不可解构。']
];
const lines=thoughts.map(([en,zh])=>{
 const div=document.createElement('div');
 div.innerHTML='<span lang="en">'+en+'</span><small lang="zh">'+zh+'</small>';
 echo.append(div);return div
});
function prepareVerse(){
 sheets[9].classList.toggle('reading',verse>=0);
 lines.forEach((el,i)=>el.classList.toggle('current',verse===i))
}
function reflect(k){
 const reading=k===9&&verse>=0;
 root.classList.toggle('reciting',reading);
 if(k!==9)return;
 prepareVerse();
 $('#prev').setAttribute('aria-label',reading?'上一句':'上一幕');
 pages[9].setAttribute('aria-hidden',String(reading));
 step.setAttribute('aria-label',reading?(verse===thoughts.length-1?'进入终章':'下一句'):'下一幕');
 $('#readout').textContent=reading?thoughts[verse][1]:chinese[group(9)]+'。'+narrative[9]
}
function focusArea(){
 bounds=sheets[current].querySelector('.paperImage').getBoundingClientRect();
}
function rest(){
 clearTimeout(armTimer);sheets[1].classList.remove('explore');sheets[10].classList.remove('evasive');
}
function finish(n){
 doneTimers();rest();
 for(let i=0;i<sheets.length;i++){
  const sheet=sheets[i];
  sheet.classList.toggle('live',i===n);
  sheet.classList.remove('preparing');sheet.style.zIndex='';sheet.style.opacity='';
  pages[i].style.opacity='';
 }
 if(current===0&&n!==0)releaseAim();
 current=n;page(current);busy=false;move=null;focusArea();
 root.classList.remove('busy');delete root.dataset.cut;
 try{history.replaceState(null,'','#'+slug[n])}catch{}
 wake();
 if(queue){let q=queue;queue=null;if(q[0]!==current){jump(...q);return}}

 prime((n+1)%sheets.length);
 if(n>0)prime(n-1)
}
function fromFocus(){return document.activeElement&&pages[current].contains(document.activeElement)}
function advance(direction){
 if(busy)return;
 if(current===9&&verse+direction>=-1&&verse+direction<thoughts.length){
   verse+=direction;reflect(9);return
 }
 if(direction===-1&&current===0&&!busy)return;
 if(current===11&&direction===-1&&prior!==10){jump(prior,true);return}
 jump(((move?.to??current)+direction+sheets.length)%sheets.length)
}

// Each pair shares a point or line in the two printed images. Run the
// same keyframes in reverse to preserve direction when going back.
function choreograph(from,to,direct){
 const turn=from===11&&to===0;
 const lo=Math.min(from,to),hi=Math.max(from,to);
 const adjacent=!direct&&hi-lo===1;
 const backwards=adjacent&&from>to;
 const direction=adjacent?lo:turn?11:to===11?12:13;
 const time=[970,1110,1000,1080,1240,1120,1270,1100,1070,1230,1240,1150,880,650][direction];
 const ease='cubic-bezier(.46,0,.18,1)';
 const arriving=sheets[to],departing=sheets[from];
 arriving.classList.add('preparing');
 const lower=backwards?arriving:departing,upper=backwards?departing:arriving;
 lower.style.zIndex='1';upper.style.zIndex='2';
 lower.style.opacity='1';upper.style.opacity='1';
 const get=r=>r.querySelector('.paperImage').getBoundingClientRect();
 const a=get(lower),b=get(upper);
 const at=(r,x,y)=>[r.left+r.width*x/836,r.top+r.height*y/470.5];
 const px=(x,y)=>'translate3d('+x.toFixed(2)+'px,'+y.toFixed(2)+'px,0)';
 function timeline(target,frames,s=0,e=1,curve=ease){
  const f=backwards?frames.slice().reverse().map(v=>v.offset==null?v:{...v,offset:1-v.offset}):frames;
  fx(target,f,(e-s)*time,(backwards?1-e:s)*time,curve)
 }
 const fade=(s,e)=>timeline(upper,[{opacity:0},{opacity:1}],s,e);
 const reveal=(path,s,e)=>timeline(upper,path.map(clipPath=>({clipPath})),s,e);
 function anchor(el,point,w,h=w){
  Object.assign(el.style,{width:w+'px',height:h+'px',left:(point[0]-w/2)+'px',top:(point[1]-h/2)+'px',visibility:'visible'})
  return el
 }
 function ride(el,stops,start=0,end=1){
  timeline(el,stops.map(([offset,opacity,transform])=>({offset,opacity,transform})),start,end);
 }
 function drift(k,x,y,z,s,e){
  timeline(k,[{transform:px(x,y)+' scale('+z+')'},{transform:'translate3d(0,0,0) scale(1)'}],s,e)
 }
 const w=book.clientWidth||innerWidth,h=book.clientHeight||innerHeight;
 const q=Math.min(w,h);
 // Move only the print. Register the focus after the responsive crop
 // and after the moving detail has come to rest.
 function rush(point,zoom,end,curve){
   const pose=z=>{
    const amount=(z-1)/(zoom-1);
    return {transform:px((w*.5-point[0])*zoom*amount,(h*.5-point[1])*zoom*amount)+' scale('+z+')'}
   };
   timeline(lower,[pose(1),pose(zoom)],0,end,curve)
 }
 const enter=[0,5,8].includes(direction)?.77:direction===3?.68:direction===13?.48:.59;
 if(from!==9||verse<0)fx(pages[from],[{opacity:1},{opacity:0}],time*.24,0,'ease-in');
 if(to!==9||verse<0)fx(pages[to],[{opacity:0},{opacity:1}],time*(1-enter),time*enter,'ease-out');
 later(()=>page(to),time*.5);
 root.dataset.cut=String(direction);
 switch(direction){
 case 0:{
   // Through the centre of the red doorway, beyond the eye.
   iris.style.transform='';
   const eye=at(a,417.5,147.5);
   rush(eye,6.65,.9,'cubic-bezier(.56,0,.36,1)');
   fade(.52,.82);
   break
 }
 case 1:{
   // A rung stretches into the sloping edge of the wall.
   const y=at(a,400,275)[1],y1=at(b,418,177)[1];
   const band=$('#railLine');band.style.top=y+'px';band.style.background='#ed331e';
   const slash=px(0,y1-y)+' rotate('+(-Math.atan2(b.height*.73,b.width)*180/Math.PI)+'deg)';
   ride(band,[[0,0,'scaleY(.3)'],[.21,1,'scaleY(2.4)'],[.66,1,slash+' scaleY(2.5)'],[1,0,slash+' scaleY(.2)']]);
   const rung=(100*y/h).toFixed(2)+'%';
   const seam='polygon(0 '+rung+',100% '+rung+',100% '+rung+',0 '+rung+')';
   reveal([seam,'polygon(0 64%,100% 9%,100% 93%,0 76%)','polygon(0 0,100% 0,100% 100%,0 100%)'],.06,.96);break
 }
 case 2:{
   // Concentric ripples leave the mouth of the horn.
   const point=at(a,515,298);
   const node=anchor($('#soundWave'),point,q*.24);node.style.opacity='1';
   Array.from(node.children).forEach((el,j)=>ride(el,[[0,0,'scale(.1)'],[.17,.87,'scale(.58)'],[1,0,'scale(4.5)']],j*.082,.8+j*.082));
   fade(.25,.78);
   drift(upper,0,0,1.088,.2,1);break
 }
 case 3:{
   // A soft edge travels down the print, clearing the feet last.
   const style=upper.style;
   const prop='maskPosition' in style?'maskPosition':('webkitMaskPosition' in style?'webkitMaskPosition':null);
   if(prop){
     timeline(upper,[{[prop]:'0% 100%'},{[prop]:'0% 0%'}],.02,.98,'cubic-bezier(.37,0,.32,1)')
   }else fade(.05,.95);
   break
 }
 case 4:{
   const x=at(a,742,72),bird=anchor($('#swallow'),x,a.width*.054,a.height*.065);
   ride(bird,[[0,0,'scale(.94)'],[.14,1,'scale(1)'],[.54,1,px(w*.047,-h*.072)+' rotate(-6deg) scale(1.24,.82)'],[1,0,px(w*.25,-h*.16)+' rotate(-14deg) scale(1.62)']]);
   timeline(lower.querySelector('.birdA'),[{opacity:1},{opacity:0}],0,.12);
   reveal(['polygon(100% 0,100% 0,100% 100%,100% 100%)','polygon(38% 0,100% 0,100% 100%,74% 100%)','polygon(0 0,100% 0,100% 100%,0 100%)'],.18,.94);
   timeline(thread,[{strokeDasharray:'780',strokeDashoffset:'-760'},{strokeDasharray:'780',strokeDashoffset:'0'}],.24,1);
   break
 }
 case 5:{
   // Let go of the red thread before the spinning head fills the frame.
   const center=at(a,147.8,111.1);
   const startAngle=parseFloat((head.style.transform||'').slice(7))||0;
   timeline(thread,[{opacity:1},{opacity:0}],.02,.26);
   timeline(head,[{transform:'rotate('+startAngle+'deg)'},{transform:'rotate('+(startAngle+570)+'deg)'}],0,.9,'cubic-bezier(.53,0,.42,1)');
   rush(center,7.8,.9,'cubic-bezier(.5,0,.37,1)');
   fade(.5,.88);
   drift(upper,0,0,1.11,.52,1);
   break
 }
 case 6:{
   // Light on the inner edge of the window becomes the blank works page.
   const v=at(a,411,204);
   const ww=w*.34,hh=h*.34;
   const box=anchor($('#lightBox'),v,ww,hh);
   const mark=px(w/2-v[0],h/2-v[1]);
   const windowSize=w<h?'scale('+(a.width*.073/ww)+','+(a.height*.2/hh)+')':'scale(.23,.61)';
   ride(box,[[0,0,windowSize],[.2,1,windowSize],[.69,1,mark+' scale(3.1)'],[1,0,mark+' scale(3.1)']]);
   fade(.5,.78);break
 }
 case 7:{
   const y=at(b,400,346)[1],pc=(100*y/h).toFixed(2)+'%';
   const band=$('#railLine');band.style.top=y+'px';band.style.background='#123c6b';
   ride(band,[[0,0,'scaleX(.04) scaleY(.3)'],[.22,1,'scaleX(.82) scaleY(.5)'],[.65,0,'scaleX(1) scaleY(.5)'],[1,0,'scaleX(1) scaleY(.5)']]);
   reveal(['inset('+pc+' 0 '+(100-parseFloat(pc))+'% 0)','inset(0% 0 0% 0)'],.16,.92);
   break
 }

 case 8:{
   // Follow the floating balloon itself. Reach solid red before opening the sky.
   const box=sun.getBoundingClientRect();
   const center=box.width>0?[box.left+box.width*.5,box.top+box.height*.475]:at(a,535,74);
   const zoom=Math.min(20,Math.max(9.8,1.55*w/(box.width||a.width*.148),1.55*h/(box.height||a.height*.27)));
   rush(center,zoom,.82,'cubic-bezier(.59,.005,.35,1)');
   timeline(cord,[{opacity:1},{opacity:0}],.2,.43);
   fade(.665,.94);
   drift(upper,-.058*w,-.065*h,1.18,.65,1);
   break
 }
 case 9:{
   // The fold follows the diagonal that is already in the print.
   const edge=$('#fold'),slope=w<h?-(Math.atan(.51*w/h)*180/Math.PI).toFixed(2):-28;
   const bend=' skewX('+slope+'deg)';
   reveal(['polygon(100% 0,100% 0,100% 100%,100% 100%)','polygon(86% 0,100% 0,100% 100%,48% 100%)','polygon(22% 0,100% 0,100% 100%,-16% 100%)','polygon(-15% 0,100% 0,100% 100%,-53% 100%)'],.04,.98);
   ride(edge,[[0,0,px(w*1.08,0)+bend],[.32,.93,px(w*.56,0)+bend],[.665,1,px(-w*.085,0)+bend],[1,0,px(-w*.455,0)+bend]],.04,.98);
   break
 }
 case 10:case 12:{
   if(direction===10){
    timeline(lower.querySelector('.shadow'),[{transform:'none',opacity:1},{transform:px(w*.165,-h*.24)+' rotate(-13deg)',opacity:0}],0,.59)
   }
   fade(.12,.73);
   const post=$('.post'),angle=w>h?7:5;
   timeline(post,[{transform:px(w*.025,-h*.085)+' rotate('+(angle+8)+'deg)',opacity:0},{transform:'rotate('+angle+'deg)',opacity:1}],.43,.97);
   timeline($('.seal'),[{opacity:0,transform:'rotate(-20deg) scale(1.21)'},{opacity:.96,transform:'rotate(-20deg) scale(.99)',offset:.66},{opacity:.88,transform:'rotate(-20deg) scale(1)'}],.83,1);
   break
 }
 case 11:{
   // Match the stamp with the red staircase at the beginning.
   const x=$('.stampArt').getBoundingClientRect(),t=x.left+x.width*.5-w*.5,y=x.top+x.height*.5-h*.5;
   timeline($('.seal'),[{opacity:.88},{opacity:0}],0,.18);
   timeline($('.post'),[{transform:w<h?'rotate(5deg)':'rotate(7deg)'},{transform:'rotate(0deg) scale(1.12)'}],0,.39);
   timeline(upper,[{opacity:0,transform:px(t,y)+' scale(.47)'},{opacity:1,transform:px(t*.50,y*.50)+' scale(.68)',offset:.5},{opacity:1,transform:'translate3d(0,0,0) scale(1)'}],.17,1);
   break
 }
 default:fade(.05,.94)
 }
 later(()=>finish(to),time+25)
}
async function jump(n,direct=false){
 if(n<0||n>=sheets.length)return;
 if(document.getElementById('exhibit').open)document.getElementById('exhibit').close();
 if(busy){if(direct)queue=[n,direct];return}
 if(n===current)return;
 if(n===11)prior=current;
 if(n===9){
   const returning=current===11&&prior===9;
   if(!returning)verse=current===10&&!direct?thoughts.length-1:-1;
   prepareVerse()
 }
 if(fromFocus())document.activeElement.blur();
 const from=current;
 busy=true;move={from,to:n};wheel=0;stopMotion();rest();doneTimers();
 root.classList.add('busy');pages[from].style.opacity='';

 try{
   await Promise.race([prime(n),new Promise(r=>setTimeout(r,480))]);
   if(reduce||!sheets[n].animate){finish(n);return}
   choreograph(from,n,direct)
 }catch(error){console.warn('Finishing cut directly',error);finish(n)}
}

function stopMotion(){if(ongoing)cancelAnimationFrame(ongoing);ongoing=0}
function wake(){
 if(ongoing||reduce||busy||document.hidden||menu.open||![3,5,8].includes(current))return;
 ongoing=requestAnimationFrame(moveDetails)
}
function moveDetails(stamp){
 ongoing=0;
 if(busy||reduce||document.hidden||menu.open)return;
 if(stamp-record<30){wake();return}
 record=stamp;
 const sec=stamp*.001,x=aim.x*2-1,y=aim.y*2-1;
 const dx=bounds.width/836,dy=bounds.height/470.5;
 if(current===3){
   const bounce=Math.sin(sec*1.7)*3+6*y;
   actor.style.transform='translateY('+bounce*dy+'px) rotate('+(x*5.6+Math.sin(sec*1.7)*1.2)+'deg)';
   tight.setAttribute('d','M155 270 Q415 '+(286+2*bounce)+' 680 270')
 }else if(current===5){
   const u=10*Math.sin(sec*.45)+13*x,v=6*Math.cos(sec*.91)+15*y,lift=Math.sin(.88*sec)*15+y*38;
   head.style.transform='rotate('+(21*x+12*Math.sin(sec*.65))+'deg)';
   cloud.style.transform='translate('+u*dx+'px,'+v*dy+'px)';
   thread.setAttribute('d','M148 111 C309 '+(216+lift)+' 363 '+(111-lift)+' 475 '+(96-lift*.56)+' C574 '+(81-lift*.56)+' 596 '+(186+lift*.5)+' '+(690+u)+' '+(163+v))
 }else if(current===8){
   const u=15*Math.sin(sec*.55)+14*x,v=4*Math.cos(sec*.99)+5*y;
   cord.setAttribute('d','M503 223 Q'+(512+u+6*Math.sin(sec))+' 169 '+(528+u)+' '+(133+v));
   sun.style.transform='translate('+u*dx+'px,'+v*dy+'px)'
 }
 wake()
}
// Measure from the printed eye, including the crop on portrait screens.
function gazeAxis(p,c,edge){
 const d=p-c,u=Math.max(-1,Math.min(1,d/Math.max(1,d<0?c:edge-c)));
 return u*(1.34-.34*Math.abs(u))
}
addEventListener('workreturn',()=>{touch=null;drifting=wheel=0;wheelLast=-1000;releaseAim()});
function track(e){
 if(current===7){releaseAim();return}
 if(current===11||busy||menu.open)return;
 aim.x=clamp(e.clientX/innerWidth);aim.y=clamp(e.clientY/innerHeight);
 if(e.pointerType==='mouse'&&!menu.open&&!reduce){
  root.classList.add('tracing');cursor.style.transform='translate3d('+(e.clientX-15)+'px,'+(e.clientY-11)+'px,0)'
 }
 if(busy||reduce||!bounds||!bounds.width)return;
 if(current===0){
  const x=gazeAxis(e.clientX,bounds.left+bounds.width*.4994,innerWidth);
  const y=gazeAxis(e.clientY,bounds.top+bounds.height*.3135,innerHeight);
  iris.style.transform='translate3d('+(x*30).toFixed(2)+'%,'+(y*14).toFixed(2)+'%,0)';
  const sx=((aim.x-.5)*3.2).toFixed(3),sy=((aim.y-.5)*1.3).toFixed(3);
  sky.style.transform='translate3d('+sx+'%,'+sy+'%,0) scale(1.038,1.017)'
 }else if(current===1||current===10){
  const x=(e.clientX-bounds.left)/bounds.width*836,y=(e.clientY-bounds.top)/bounds.height*470.5;
  const near=current===1?Math.hypot((x-400)/139,(y-251)/89)<1:Math.hypot((x-611)/133,(y-393)/75)<1;
  const klass=current===1?'explore':'evasive';
  if(sheets[current].classList.contains(klass)!==near)sheets[current].classList.toggle(klass,near);
  clearTimeout(armTimer);
  if(near)armTimer=setTimeout(rest,current===1?2400:1830)
 }
}
// One deliberate swipe turns one page. Keep taps on the maze and the
// bird's shadow alive for a moment after the finger leaves the glass.
function releaseAim(){
 aim.x=aim.y=.5;iris.style.transform='';sky.style.transform='';root.classList.remove('tracing')
}
book.onpointermove=e=>{
 if(e.pointerType==='touch'&&(!touch||e.pointerId!==touch.id))return;
 track(e)
};
book.onpointerleave=e=>{
 if(e?.pointerType==='touch')return;
 if(current===0&&e?.relatedTarget){root.classList.remove('tracing');return}
 releaseAim();rest()
};
// The title and navigation can sit outside the book's pointer region.
window.addEventListener('pointermove',e=>{
 if(current===0&&e.pointerType==='mouse'&&!busy&&!menu.open&&!book.contains(e.target)){
  track(e);root.classList.remove('tracing')
 }
},{passive:true});
window.addEventListener('pointerout',e=>{
 if(current===0&&e.pointerType==='mouse'&&!e.relatedTarget)releaseAim()
});
window.addEventListener('blur',()=>{touch=null;releaseAim();rest()});
book.onpointerdown=e=>{
 if(busy||menu.open||e.isPrimary===false||(e.button!=null&&e.button!==0)||e.target?.closest?.('button,a,address')){
   touch=null;return
 }
 track(e);
 touch={x:e.clientX,y:e.clientY,id:e.pointerId,at:performance.now(),width:innerWidth,height:innerHeight};
 try{book.setPointerCapture(e.pointerId)}catch{}
};
book.onpointercancel=()=>{touch=null;releaseAim();rest()};
book.onpointerup=e=>{
 if(!touch||touch.id!==e.pointerId)return;
 const start=touch;touch=null;
 if(busy||menu.open||innerWidth!==start.width||Math.abs(innerHeight-start.height)>90)return;
 const dx=e.clientX-start.x,dy=e.clientY-start.y;
 const horizontal=Math.abs(dx)>Math.abs(dy);
 const distance=Math.max(Math.abs(dx),Math.abs(dy));
 const mobile=e.pointerType==='touch'||e.pointerType==='pen';
 const duration=performance.now()-start.at;
 const threshold=mobile?Math.min(46,Math.max(28,Math.min(innerWidth,innerHeight)*.086)):42;
 if(mobile)releaseAim();
 if(mobile&&horizontal&&(start.x<19||start.x>innerWidth-19)&&distance>12)return;
 if(distance>=threshold||(mobile&&distance>=24&&duration<180)){
   advance((horizontal?dx:dy)<0?1:-1)
 }else if(distance<=11&&duration<550&&(current===0||current===9)){
   advance(1)
 }
};
if(!window.PointerEvent&&'ontouchstart' in window&&book.addEventListener){
 const asPointer=(ev,t)=>({target:ev.target,pointerId:t.identifier,pointerType:'touch',clientX:t.clientX,clientY:t.clientY});
 book.addEventListener('touchstart',e=>{
   if(e.touches.length===1)book.onpointerdown(asPointer(e,e.touches[0]));
   else book.onpointercancel()
 },{passive:true});
 book.addEventListener('touchmove',e=>{if(touch&&e.touches.length===1)book.onpointermove(asPointer(e,e.touches[0]))},{passive:true});
 book.addEventListener('touchend',e=>{if(touch&&e.changedTouches.length)book.onpointerup(asPointer(e,e.changedTouches[0]))},{passive:true});
 book.addEventListener('touchcancel',book.onpointercancel,{passive:true})
}

window.addEventListener('wheel',e=>{
 if(menu.open||document.getElementById('exhibit').open||e.ctrlKey)return;
 if(Math.abs(e.deltaY)<Math.abs(e.deltaX))return;
 e.preventDefault();let tick=performance.now();let d=e.deltaY*(e.deltaMode===1?22:e.deltaMode===2?innerHeight:1);
 // Ignore touchpad momentum after a turn. A new direction or a pause
 // starts a fresh gesture, even on the three untimed pages of text.
 const sign=Math.sign(d),gap=tick-wheelLast;
 wheelLast=tick;
 if(!sign)return;
 if(gap>145||sign*drifting<0){drifting=0;wheel=0}
 if(busy){wheel=0;drifting=sign;return}
 if(drifting)return;
 if(d*wheel<0)wheel=0;
 wheel+=d;
 if(Math.abs(wheel)>=34){drifting=sign;wheel=0;advance(sign)}
},{passive:false});
window.addEventListener('keydown',e=>{
 if(menu.open||document.getElementById('exhibit').open||e.altKey||e.ctrlKey||e.metaKey||e.repeat)return;
 if((e.key===' '||e.key==='Enter')&&e.target.closest('a,button'))return;
 if(['ArrowDown','ArrowRight','PageDown',' '].includes(e.key)){e.preventDefault();advance(1)}
 if(['ArrowUp','ArrowLeft','PageUp'].includes(e.key)){e.preventDefault();advance(-1)}
 if(e.key==='Home')jump(0,true);
 if(e.key==='End')jump(11,true);
 if(e.key==='Escape'&&current===11)jump(prior,true);
 if(e.key.toLowerCase()==='c')jump(11,true);
 if(e.key.toLowerCase()==='i')showMenu();
 if(e.key.toLowerCase()==='w')jump(7,true)
});

let lastWidth=innerWidth,lastHeight=innerHeight;
function fitBook(){
 const flipped=(lastWidth>lastHeight)!==(innerWidth>innerHeight);
 if(flipped||Math.abs(lastWidth-innerWidth)>50){touch=null;if(current===0)releaseAim()}
 lastWidth=innerWidth;lastHeight=innerHeight;
 if(window.CSS&&!window.CSS.supports('height','100dvh')){
   root.style.setProperty('--unit',(innerHeight/100)+'px')
 }
 if(flipped&&busy&&move&&root.dataset.cut!==undefined){
   finish(move.to);return
 }
 if(!busy){focusArea();wake()}
}
addEventListener('resize',fitBook);
if(window.visualViewport)window.visualViewport.addEventListener('resize',fitBook);
if(window.CSS&&!window.CSS.supports('height','100dvh'))root.style.setProperty('--unit',(innerHeight/100)+'px');
addEventListener('hashchange',()=>{const i=slug.indexOf(location.hash.slice(1));if(i!==-1)jump(i,true)});
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopMotion();releaseAim()}else{focusArea();wake()}});
if(pref.addEventListener)pref.addEventListener('change',e=>{reduce=e.matches;stopMotion();rest();releaseAim();wake()});
page(current);
sheets.forEach((s,k)=>s.classList.toggle('live',k===current));
focusArea();wake();
prime(current);
prime((current+1)%sheets.length);

})();