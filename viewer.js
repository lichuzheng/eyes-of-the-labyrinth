'use strict';
window.modelData={};
(()=>{
const cache=new Map();
const loading=new Map();
function prepare(id){
 if(window.modelData[id])return Promise.resolve();
 if(!loading.has(id))loading.set(id,new Promise((resolve,reject)=>{
  const tag=document.createElement('script');
  tag.src='models/'+id+'.js';
  tag.onerror=()=>{loading.delete(id);tag.remove();reject(Error(id))};
  tag.onload=()=>{tag.remove();if(window.modelData[id])resolve();else tag.onerror()};
  document.head.append(tag)
 }));
 return loading.get(id)
}
const vertex=`#version 300 es
precision highp float;
in vec3 position,normal,tint;
out vec3 N,ink,P;
uniform vec2 angle,fit;
uniform float scale;
vec3 view(vec3 p){
 float a=angle.x,b=angle.y;
 float x=p.x*cos(a)+p.z*sin(a),z=p.z*cos(a)-p.x*sin(a);
 return vec3(x,p.y*cos(b)-z*sin(b),p.y*sin(b)+z*cos(b));
}
void main(){
 P=view(position);N=view(normal);ink=tint;
 float lens=4.8/(4.8-P.z);
 gl_Position=vec4(P.xy*scale*fit*lens,-P.z*.5,1.);
}`;
const fragment=`#version 300 es
precision highp float;
in vec3 N,ink,P;
uniform float clay,skin;
out vec4 color;
void main(){
 vec3 n=normalize(N);
 if(!gl_FrontFacing)n=-n;
 vec3 V=normalize(vec3(0.,0.,4.8)-P);
 vec3 L=normalize(vec3(-.62,.93,.83));
 vec3 R=normalize(vec3(.78,.37,-.6));
 vec3 F=normalize(vec3(.83,-.35,.42));
 float key=max(0.,dot(L,n)),fill=max(dot(F,n),0.);
 float rim=pow(max(dot(n,R),0.),2.);
 float gloss=pow(max(dot(normalize(L+V),n),0.),mix(52.,18.,clay));
 float edge=pow(1.-max(dot(n,V),0.),3.);
 vec3 base=mix(ink,vec3(.765,.71,.65),clay);
 vec3 lit=base*(.38+.69*key+vec3(.19,.22,.29)*fill+.055*n.y);
 lit+=vec3(1.,.88,.76)*gloss*mix(.18,.08,clay)+vec3(.76,.83,.94)*rim*.39+edge*.07;
 lit+=vec3(.08,.004,.005)*skin*(1.-clay)*max(0.,-.3*n.y+.44);
 color=vec4(lit,1.);
}`;
function pipeline(gl,id){
 const p=gl.createProgram();
 for(const [type,s] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
  const sh=gl.createShader(type);gl.shaderSource(sh,s);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
  gl.attachShader(p,sh);gl.deleteShader(sh);
 }
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));gl.useProgram(p);
 const u=name=>gl.getUniformLocation(p,name);
 const b=atob(window.modelData[id]),buf=new Uint8Array(b.length);
 for(let i=0;i<b.length;i++)buf[i]=b.charCodeAt(i);
 const [num,count]=new Uint32Array(buf.buffer,0,2);
 function upload(type,arr){const g=gl.createBuffer();gl.bindBuffer(type,g);gl.bufferData(type,arr,gl.STATIC_DRAW);return g}
 const pos=upload(gl.ARRAY_BUFFER,buf.subarray(8,8+num*12));
 const ind=upload(gl.ELEMENT_ARRAY_BUFFER,buf.subarray(8+num*12));
 for(const [key,type,offset] of [['position',gl.SHORT,0],['normal',gl.BYTE,6],['tint',gl.UNSIGNED_BYTE,9]]){
  const a=gl.getAttribLocation(p,key);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,type,true,12,offset)
 }
 gl.clearColor(0,0,0,0);gl.enable(gl.DEPTH_TEST);
 gl.uniform1f(u('skin'),id==='thumb'?1:0);
 const A=u('angle'),B=u('fit'),C=u('clay'),S=u('scale');
 return {
  render(yaw,pitch,zoom,clay){
   const aspect=gl.canvas.width/gl.canvas.height;
   const factor=id==='boat'?Math.min(.86/aspect,1.34):id==='thumb'?Math.min(.84,1.93/aspect):Math.min(.82,.85/aspect);
   gl.viewport(0,0,gl.canvas.width,gl.canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.uniform2f(A,yaw,pitch);gl.uniform2f(B,1/aspect,1);gl.uniform1f(C,clay?1:0);gl.uniform1f(S,zoom*factor);
   gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,0)
  },
  dispose(){gl.deleteBuffer(pos);gl.deleteBuffer(ind);gl.deleteProgram(p)}
 };
}
window.exhibitModel=({id,holder,ctrl,image,reduced})=>{
 const armor=id.startsWith('m'),boat=id==='boat',frames=armor?18:36,canvas=document.createElement('canvas');
 canvas.setAttribute('aria-label','拖动旋转，滚轮缩放');canvas.tabIndex=0;let live=true,frame=0;
 let yaw=armor?.24:boat?.43:-.5,pitch=armor?.33:boat?.5:.06,zoom=1,clay=!boat,auto=false,drag=null,engine,resize;
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
 const note=document.createElement('div');note.className='modelNote';note.textContent='正在载入模型…';holder.append(note);
 let fallbackOff=()=>{};
 const fallback=()=>{
  if(!live)return;
  canvas.remove();image.hidden=false;note.textContent='正在载入转台…';
  const atlas=new Image(), spin=document.createElement('canvas');
  spin.width=armor?512:boat?800:360;spin.height=armor?400:boat?560:640;
  spin.style.objectFit='contain';
  const ctx=spin.getContext('2d');
  let angle=0,timeout=0,tracking;
  function paint(){
   const n=((Math.round(angle)%frames)+frames)%frames,w=spin.width,h=spin.height;
   ctx.drawImage(atlas,n%6*w,Math.floor(n/6)*h,w,h,0,0,w,h);
  }
  function play(){clearInterval(timeout);if(auto)timeout=setInterval(()=>{angle+=1;paint()},140)}
  atlas.onload=()=>{
   if(!live)return;
   holder.append(spin);image.hidden=true;
   note.textContent='转台展示 · 左右拖动旋转';note.classList.add('vanish');
   const toggle=ctrl(auto?'暂停':'旋转',()=>{auto=!auto;toggle.textContent=auto?'暂停':'旋转';play()});
   ctrl('复位',()=>{auto=false;toggle.textContent='旋转';play();angle=0;paint()});
   spin.onpointerdown=e=>{spin.setPointerCapture(e.pointerId);tracking=[e.clientX,angle];auto=false;toggle.textContent='旋转';play()};
   spin.onpointermove=e=>{if(tracking){angle=tracking[1]+frames*(e.clientX-tracking[0])/spin.clientWidth;paint()}};
   spin.onpointerup=spin.onpointercancel=()=>tracking=null;
   paint();play()
  };
  atlas.onerror=()=>note.textContent='模型渲染图';
  atlas.src=getAsset(id+'-spin.webp');
  fallbackOff=()=>{clearInterval(timeout);atlas.onload=null}
 };
 if(!gl){fallback();return ()=>{live=false;fallbackOff()}}
 prepare(id).then(()=>{
  if(!live)return;
  engine=pipeline(gl,id);holder.append(canvas);image.hidden=true;
  note.textContent='拖动旋转 · 滚轮缩放';note.classList.add('vanish');
  
  function $(s){return document.querySelector(s)}
  function tool(name,fn){return ctrl(name,fn)}
  const toggle=tool('暂停',()=>{auto=!auto;labels();render()});
  const mode=tool('灰模',()=>{clay=!clay;labels();render()});
  function labels(){toggle.textContent=auto?'暂停':'旋转';mode.textContent=clay?'着色':'灰模'}
  function stop(){auto=false;labels();cancelAnimationFrame(frame);frame=0}
  function magnify(f){zoom=Math.min(3.5,Math.max(.55,zoom*f));render()}
  tool('缩小',()=>magnify(.8));tool('放大',()=>magnify(1.25));tool('复位',()=>{stop();yaw=armor?.24:boat?.43:-.5;pitch=armor?.33:boat?.5:.06;zoom=1;render()});
  labels();
  let last=0;
  function tick(now){frame=0;if(!live||!auto)return;if(now-last<32){frame=requestAnimationFrame(tick);return}
    yaw+=Math.min(.065,(now-last)*.001)*.34;last=now;render()
  }
  function render(){if(!live)return;engine.render(yaw,pitch,zoom,clay);if(auto&&!frame)frame=requestAnimationFrame(tick)}
  canvas.onpointerdown=e=>{stop();canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,yaw,pitch]};
  canvas.onpointermove=e=>{if(!drag)return;
   yaw=drag[2]+(e.clientX-drag[0])*5.6/canvas.clientWidth;
   pitch=drag[3]+(e.clientY-drag[1])*4/canvas.clientHeight;render()
  };
  canvas.onpointerup=canvas.onpointercancel=()=>drag=null;
  canvas.onwheel=e=>{e.preventDefault();magnify(Math.exp(-e.deltaY*.0013))};
  canvas.onkeydown=e=>{if(!e.key.startsWith('Arrow'))return;e.stopPropagation();e.preventDefault();stop();
    if(e.key==='ArrowUp'||e.key==='ArrowDown')pitch+=e.key==='ArrowUp'?-.12:.12;
    else yaw+=e.key==='ArrowLeft'?-.14:.14;render()
  };
  resize=new ResizeObserver(()=>{
   const ratio=Math.min(1.7,devicePixelRatio||1,1850/Math.max(holder.clientWidth,holder.clientHeight));
   canvas.width=Math.max(2,Math.round(holder.clientWidth*ratio));canvas.height=Math.max(2,Math.round(holder.clientHeight*ratio));render()
  });resize.observe(holder);
 }).catch(fallback);
 return ()=>{live=false;fallbackOff();cancelAnimationFrame(frame);resize?.disconnect();engine?.dispose();gl.getExtension('WEBGL_lose_context')?.loseContext()}
};
})();
