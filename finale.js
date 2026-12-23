(()=>{
const root=document.documentElement,button=document.querySelector('button'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
let pending=0,subscriber;
function request(){if(!pending&&!document.hidden)pending=requestAnimationFrame(now=>{pending=0;if(subscriber?.({now})())request()})}
function pause(value){root.classList.toggle('motion-paused',value);button.setAttribute('aria-label',value?'Запустить анимацию':'Приостановить анимацию');request()}
pause(reduce.matches)
button.onclick=()=>pause(!root.classList.contains('motion-paused'))
reduce.addEventListener?.('change',()=>pause(reduce.matches))
document.addEventListener('visibilitychange',request)
window.PremierMotion={request,subscribe(cb){subscriber=cb;button.hidden=!root.classList.contains('webgl-ready');request()}}
})();
(()=>{const root=document.documentElement,hero=document.querySelector('.story-intro'),canvas=document.querySelector('#gold-scene');let paused=root.classList.contains('motion-paused');
 // Closed parametric gold ribbon: indexed mesh with smooth normals and MSAA.
 const gl=canvas.getContext('webgl',{alpha:false,antialias:true,powerPreference:'low-power'});
 let renderScene=()=>false;
 if(gl){
 const vertex=`attribute vec3 aPosition;attribute vec3 aNormal;uniform float uTime;uniform vec2 uPointer;uniform float uAspect;varying vec3 vNormal;varying vec3 vPosition;
 mat3 rx(float a){float c=cos(a),s=sin(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}mat3 ry(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}mat3 rz(float a){float c=cos(a),s=sin(a);return mat3(c,s,0.,-s,c,0.,0.,0.,1.);}
 void main(){mat3 m=rz(-.26+sin(uTime*.12)*.13)*ry(.32+sin(uTime*.17)*.23+uPointer.x*.3)*rx(.32+uPointer.y*.25);vec3 p=m*aPosition;vPosition=p;vNormal=m*aNormal;float z=5.5-p.z;float scale=min(2.8,uAspect*4.1);gl_Position=vec4(p.x*scale/uAspect,p.y*scale,(z-1.)/9.*z,z);}`;
 const fragment=`precision highp float;varying vec3 vNormal;varying vec3 vPosition;
 void main(){vec3 n=normalize(vNormal);if(!gl_FrontFacing)n=-n;vec3 v=normalize(vec3(0.,0.,5.5)-vPosition);vec3 r=reflect(-v,n);float panel=pow(max(0.,1.-abs(r.x*.7+r.y*.55-.12)),14.);float strip=pow(max(0.,1.-abs(r.y+r.z*.2+.3)),35.);float d=max(dot(n,normalize(vec3(-3.,4.,5.))),0.);float rim=pow(1.-max(dot(n,v),0.),3.);vec3 gold=vec3(.83,.55,.19);vec3 col=gold*(.15+.35*d)+gold*(panel*1.65+strip*.65)+vec3(.32,.21,.065)*rim;col=col/(1.+col*.4);gl_FragColor=vec4(pow(col,vec3(.85)),1.);}`;
 function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);return gl.getShaderParameter(s,gl.COMPILE_STATUS)?s:null;}
 const vs=shader(gl.VERTEX_SHADER,vertex),fs=shader(gl.FRAGMENT_SHADER,fragment);
 if(vs&&fs){const program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
 if(gl.getProgramParameter(program,gl.LINK_STATUS)){gl.useProgram(program);
 function point(u,v){const c=Math.cos(u),s=Math.sin(u),twist=u*2+.35;const x=.28*Math.cos(v),z=.075*Math.sin(v);const radial=x*Math.cos(twist)-z*Math.sin(twist),depth=x*Math.sin(twist)+z*Math.cos(twist);const radius=1.42+.055*Math.cos(u*3);return [(radius+radial)*c,(radius+radial)*s,depth];}
 const positions=[],normals=[],indices=[],rows=224,cols=40;
 for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){const u=i/rows*Math.PI*2,v=j/cols*Math.PI*2,p=point(u,v),q=point(u+.0001,v),r=point(u,v+.0001),a=q.map((x,k)=>x-p[k]),b=r.map((x,k)=>x-p[k]);let n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],length=Math.hypot(...n);positions.push(...p);normals.push(...n.map(x=>x/length));}
 for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){const a=i*(cols+1)+j,b=a+cols+1;indices.push(a,b,a+1,b,b+1,a+1);}
 for(const [name,data] of [['aPosition',positions],['aNormal',normals]]){const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,0,0);}
 const index=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);gl.enable(gl.DEPTH_TEST);gl.clearColor(.035,.034,.03,1);
 const time=gl.getUniformLocation(program,'uTime'),pointer=gl.getUniformLocation(program,'uPointer'),aspect=gl.getUniformLocation(program,'uAspect');let x=0,y=0,tx=0,ty=0,elapsed=3,last=0,visible=true;
 function size(){const r=canvas.getBoundingClientRect(),ratio=Math.min(devicePixelRatio||1,innerWidth<681?1.4:1.75);canvas.width=Math.round(r.width*ratio);canvas.height=Math.round(r.height*ratio);gl.viewport(0,0,canvas.width,canvas.height);renderScene(performance.now(),true);}
 const touchDevice=matchMedia('(pointer:coarse)');let releaseTimer;function aim(e){clearTimeout(releaseTimer);const r=hero.getBoundingClientRect();tx=Math.max(-1,Math.min(1,(e.clientX-r.left)/r.width*2-1));ty=Math.max(-1,Math.min(1,(e.clientY-r.top)/r.height*2-1));}hero.addEventListener('pointerdown',e=>{aim(e);if(e.pointerType==='touch')ty=Math.min(1,ty+.55)},{passive:true});hero.addEventListener('pointermove',aim,{passive:true});function release(){clearTimeout(releaseTimer);releaseTimer=setTimeout(()=>{tx=ty=0},500)}hero.addEventListener('pointerleave',release);hero.addEventListener('pointerup',release);hero.addEventListener('pointercancel',release);
 renderScene=(now,force=false)=>{const dt=Math.min((now-last)/1000||0,.04);last=now;if(!force&&(paused||!visible||document.hidden))return false;if(!paused){elapsed+=dt*(touchDevice.matches?3.4:1.6);const ease=1-Math.exp(-dt*5);x+=(tx-x)*ease;y+=(ty-y)*ease}gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform1f(time,elapsed);gl.uniform2f(pointer,x,y);gl.uniform1f(aspect,canvas.width/canvas.height);gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);return !paused&&visible&&!document.hidden;};
 new ResizeObserver(size).observe(canvas);new IntersectionObserver(e=>{visible=e[0].isIntersecting;window.PremierMotion.request()}).observe(hero);size();root.classList.add('webgl-ready');canvas.dataset.renderer='smooth-mesh';document.addEventListener('premier:motion',()=>renderScene(performance.now(),true));canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();visible=false;root.classList.remove('webgl-ready');canvas.hidden=true;document.querySelector('button').hidden=true});
 }} }

new MutationObserver(()=>{paused=root.classList.contains('motion-paused');renderScene(performance.now(),true)}).observe(root,{attributes:true,attributeFilter:['class']});window.PremierMotion.subscribe(state=>()=>renderScene(state.now));})();