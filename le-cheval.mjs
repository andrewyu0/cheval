// LE CHEVAL: photo-referenced reconstruction, not a scan.
// Coordinates x (length), y (height), z (depth), in metres before envelope normalization.
const canvas=document.getElementById('horse-canvas'), info=document.getElementById('horse-meta'), err=document.getElementById('horse-error');
const gl=canvas.getContext('webgl',{antialias:true,alpha:false,preserveDrawingBuffer:true});
const PI=Math.PI, TAU=2*PI, add=(a,b)=>a.map((v,i)=>v+b[i]), sub=(a,b)=>a.map((v,i)=>v-b[i]), mul=(a,s)=>a.map(v=>v*s), dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0), cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], norm=a=>mul(a,1/(Math.hypot(...a)||1)), mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t), clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const faces=[], meshPts=[];
function tri(a,b,c,na,nb,nc,tone=0){let f=norm(cross(sub(b,a),sub(c,a)));if(Math.hypot(...f)<.1)return;faces.push([a,b,c,na||f,nb||f,nc||f,tone]);meshPts.push(a,b,c)}
function quad(a,b,c,d,t=0){tri(a,b,c,null,null,null,t);tri(a,c,d,null,null,null,t)}
function poly(p,fs,t=0){for(const f of fs)for(let j=1;j<f.length-1;j++)tri(p[f[0]],p[f[j]],p[f[j+1]],null,null,null,t)}
function cat(a,b,c,d,t){return .5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t)}
function spline(rows,s){const k=Math.min(rows.length-2,Math.floor(s*(rows.length-1))),t=s*(rows.length-1)-k;return rows[k].map((_,i)=>cat(rows[Math.max(0,k-1)][i],rows[k][i],rows[k+1][i],rows[Math.min(rows.length-1,k+2)][i],t))}
function surface(fn,U=40,V=64,tone=0,wrap=false){let p=[],n=[];for(let i=0;i<=U;i++){p[i]=[];n[i]=[];for(let j=0;j<=V;j++){let u=i/U,v=j/V,q=fn(u,v),du=sub(fn(clamp(u+.0001,0,1),v),fn(clamp(u-.0001,0,1),v)),dv=sub(fn(u,wrap?(v+.0001)%1:clamp(v+.0001,0,1)),fn(u,wrap?(v+.9999)%1:clamp(v-.0001,0,1)));p[i][j]=q;n[i][j]=norm(cross(du,dv));}}for(let i=0;i<U;i++)for(let j=0;j<V;j++){tri(p[i][j],p[i+1][j],p[i+1][j+1],n[i][j],n[i+1][j],n[i+1][j+1],tone);tri(p[i][j],p[i+1][j+1],p[i][j+1],n[i][j],n[i+1][j+1],n[i][j+1],tone);}}
function prism(bottom,top,t=0){let p=bottom.concat(top),N=bottom.length,fs=[Array.from({length:N},(_,i)=>N-1-i),Array.from({length:N},(_,i)=>N+i)];for(let i=0;i<N;i++)fs.push([i,(i+1)%N,(i+1)%N+N,i+N]);poly(p,fs,t)}
function superc(x,p){return Math.sign(x)*Math.pow(Math.abs(x),p)}
function capLoft(rows,tone=0,p=1){const fn=(u,v)=>{let [x,y,w,h,bias]=spline(rows,u),a=v*TAU,s=Math.sin(a),c=Math.cos(a);return [x,y+h*superc(s,p),bias+w*superc(c,p)]};surface(fn,48,64,tone,true);for(const u of [0,1])for(let j=0;j<64;j++){let [x,y,,,z]=spline(rows,u);tri([x,y,z],fn(u,j/64),fn(u,(j+1)/64),null,null,null,tone)}}
function rod(a,b,w0,w1,d0,d1,tone=0,round=.3){
 let axis=norm(sub(b,a)),u=norm(cross(axis,[0,0,1]));if(Math.hypot(...u)<.1)u=[1,0,0];let v=norm(cross(axis,u));
 const fn=(s,t)=>{let c=mix(a,b,s),r=t*TAU,w=w0+(w1-w0)*s,d=d0+(d1-d0)*s;return add(c,add(mul(u,w*superc(Math.cos(r),round)),mul(v,d*superc(Math.sin(r),round))))};
 surface(fn,8,32,tone,true);for(const s of [0,1])for(let j=0;j<32;j++)tri(s?b:a,fn(s,j/32),fn(s,(j+1)/32),null,null,null,tone)
}
function basis(axis){let n=norm(axis),u=norm(cross(n,[0,1,0]));if(Math.hypot(...u)<.1)u=[1,0,0];return [u,norm(cross(n,u)),n]}
function ring(c,axis,r1,r2,depth,wall,shape=1,tone=0,start=0,end=TAU){let [u,v,n]=basis(axis);let fn=(s,t)=>{let a=start+(end-start)*t,theta=s*TAU,rad=wall*(.5+.5*Math.cos(theta)),ax=depth*.5*Math.sin(theta);return add(c,add(mul(n,ax),add(mul(u,(r1-rad)*superc(Math.cos(a),shape)),mul(v,(r2-rad)*superc(Math.sin(a),shape)))))};surface(fn,24,80,tone,end-start>6.2)}
function cylinder(c,axis,r,d,tone=0){let [u,v,n]=basis(axis);rod(add(c,mul(n,-d/2)),add(c,mul(n,d/2)),r,r,r,r,tone,1)}
function ellipsoid(c,r,tone=0){surface((s,t)=>{let a=PI*(s-.5),b=TAU*t;return add(c,[r[0]*Math.cos(a)*Math.cos(b),r[1]*Math.sin(a),r[2]*Math.cos(a)*Math.sin(b)])},28,48,tone,true)}
// Heavy irregular casting base: slanted top and six-sided outline.
prism([[-.46,0,-.38],[.30,0,-.43],[.43,0,-.17],[.43,0,.32],[-.05,0,.46],[-.46,0,.31]],[[-.46,.15,-.38],[.30,.105,-.43],[.43,.09,-.17],[.43,.09,.32],[-.05,.22,.46],[-.46,.17,.31]],-.02);
// Triangular support rises from base, with asymmetric thick folded planes.
poly([[-.36,.14,-.36],[.22,.13,-.35],[.13,.17,.10],[-.17,.69,-.15],[-.32,.52,-.30],[-.01,.13,.30]],[[0,1,3,4],[0,4,5],[4,3,5],[3,1,2,5],[0,5,2,1]],-.025);
// Rear slanted blade: broad in the visible side, narrows into the base.
poly([[-.72,.76,.12],[-.64,.83,.37],[-.48,.84,.42],[.04,.21,.43],[.19,.12,.28],[.04,.12,.13],[-.43,.49,.01],[-.58,.83,-.31],[-.47,.75,-.43],[.05,.16,-.32],[.18,.12,-.20]],[[0,1,2,3,6],[3,4,5,6],[0,6,5,9,8,7],[7,8,9,10,4,3,2],[9,5,4,10],[0,7,2,1]],.035);
// Back arched hood, open rounded rear edge and tapered neck. The negative-z side is closed by a broad shield.
const arch=[[-.53,.89,.39,.30,-.01],[-.34,1.09,.43,.275,0],[-.10,1.23,.39,.205,-.02],[.12,1.29,.31,.14,-.015],[.21,1.30,.265,.115,0]];
function hood(s,t,inside=false){let [x,y,w,h,z]=spline(arch,s),a=-.67+t*(PI+1.34),axis=norm([.75,.66*(1-s)+.15,0]),up=[-axis[1],axis[0],0],R=inside?.035:0;let depth=(w-R)*Math.cos(a),vert=(h-R)*Math.sin(a);return add([x,y,z],add(mul(up,vert),[0,0,depth]))}
surface((s,t)=>hood(s,t),52,80,.005);surface((s,t)=>hood(s,1-t,true),52,80,-.035);
for(let j=0;j<80;j++){let u=j/80,v=(j+1)/80;quad(hood(0,u),hood(0,v),hood(0,v,true),hood(0,u,true),-.01);quad(hood(1,u),hood(1,u,true),hood(1,v,true),hood(1,v),-.01)}
for(let j=0;j<52;j++)for(let t of [0,1])quad(hood(j/52,t),hood((j+1)/52,t),hood((j+1)/52,t,true),hood(j/52,t,true),-.018);
// Rear flywheel: canted internal rim, hub and blunt spokes recessed beneath outer arch.
let rear=[-.43,.91,.065],ax=[-.66,-.19,.73], [ru,rv,rn]=basis(ax);
ring(rear,ax,.286,.28,.112,.073,1,-.006);
cylinder(add(rear,mul(rn,-.045)),ax,.226,.12,-.07);
for(let i=0;i<4;i++){let a=i*TAU/4+.18,dir=add(mul(ru,Math.cos(a)),mul(rv,Math.sin(a))),p=add(rear,mul(rn,.035));rod(add(p,mul(dir,.075)),add(p,mul(dir,.237)),.052,.07,.04,.038,-.006,.16)}
cylinder(add(rear,mul(rn,.065)),ax,.083,.09,.01);
// Substantial back-side curved shield folds toward base, hides much of flywheel from reverse.
surface((s,t)=>{let a=hood(s,1),b=[-.05+s*.22,.15+s*.61,-.30+s*.02];let p=mix(a,b,t);p[2]-=.10*Math.sin(PI*t)*(1-s);return p},48,42,.008);
quad(hood(0,1),[-.05,.15,-.30],[-.22,.14,-.21],[-.58,.83,-.31],-.01);
quad(hood(1,1),hood(1,1,true),[.17,.76,-.28],[.17,.76,-.23],-.025);
// Upper wedge/head: scooped lower surface, pointed crown and broad flattened nose.
capLoft([[.075,1.275,.17,.19,-.015],[.17,1.30,.257,.188,-.005],[.32,1.27,.30,.15,.002],[.50,1.21,.275,.109,.01],[.67,1.145,.155,.061,.019],[.758,1.117,.08,.034,.018]],.01,.66);
// Under the snout a hooked tapered pendant, rounded tip.
capLoft([[.45,1.095,.14,.055,.018],[.56,1.058,.145,.09,.01],[.64,.994,.11,.105,.006],[.69,.932,.075,.07,.019],[.68,.886,.038,.05,.019],[.642,.859,.014,.025,.02]],-.002,.95);
ellipsoid([.64,.854,.02],[.045,.047,.052],.008);
// Neck housing: rounded squarish cheeks, socket cavity and inset disc on each side.
for(const z of [-1,1]){
 let c=[.325,.936,.207*z],axis=[.04,.015,z];
 ring(c,axis,.244,.205,.17,.067,.47,.013);
 cylinder(add(c,mul(norm(axis),-.045)),axis,.160,.09,-.075);
 cylinder(add(c,mul(norm(axis),.036)),axis,.105,.10,-.009);
 // On the forward side the strut rises vertically from the pedestal; the reverse side stretches diagonally backwards.
 let pivot=add(c,[.004,.061,.105*z]);
 if(z===1){rod([.025,.225,.275],pivot,.058,.085,.065,.05,.018,.25);rod([.025,.21,.275],[.045,.33,.29],.105,.077,.10,.07,-.005,.5)}
 else{rod([-.19,.48,-.319],pivot,.086,.063,.055,.06,.022,.25)}
}
// small bridging block beneath crown; folded interior gusset keeps visible openings.
poly([[.24,.76,-.18],[.47,.77,-.18],[.45,1.11,-.17],[.22,1.07,-.11],[.23,.79,.09],[.45,.78,.09],[.39,1.09,.10]],[[0,1,2,3],[0,3,6,4],[1,5,6,2],[0,4,5,1],[4,6,5],[3,2,6]],-.04);
rod([-.20,.34,-.05],[.19,.953,-.06],.045,.045,.035,.035,-.045,.15);
// Exact published envelope, not a metric scan: independent axes normalized to collection size.
const lo=[Infinity,Infinity,Infinity],hi=lo.map(x=>-x);for(const p of meshPts)for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],p[i]);hi[i]=Math.max(hi[i],p[i])}
const extent=[1.53035,1.4986,.95885],scale=extent.map((e,i)=>e/(hi[i]-lo[i])),center=lo.map((v,i)=>(hi[i]+v)/2);
const verts=[],lines=[];for(const f of faces){const p=f.slice(0,3).map(v=>v.map((n,i)=>(n-center[i])*scale[i])),ns=f.slice(3,6).map(v=>norm(v.map((n,i)=>n/scale[i])));for(let i=0;i<3;i++)verts.push(...p[i],...ns[i],f[6]);for(const [a,b] of [[0,1],[1,2],[2,0]])lines.push(...p[a],...p[b]);}
info.textContent=faces.length.toLocaleString()+' triangles · 153.0 × 149.9 × 95.9 cm (catalogue envelope) · interpreted geometry';
if(!gl){err.hidden=false;err.textContent='WebGL unavailable. Use the original cast photographs below.'}else{
 const vert='precision mediump float;attribute vec3 p,n;attribute float tone;uniform vec3 right,up,forward;uniform vec2 aspect,shift;uniform float zoom;varying vec3 N,P;varying float T;void main(){P=p;N=n;T=tone;vec3 v=vec3(dot(p,right),dot(p,up),dot(p,forward));gl_Position=vec4(v.xy*aspect*zoom+shift,-v.z*.28,1.);}';
 const frag='precision mediump float;uniform vec3 right,up,forward;uniform float clay,wire;varying vec3 N,P;varying float T;void main(){if(wire>.5){gl_FragColor=vec4(.11,.11,.11,1.);return;}vec3 n=normalize(N);if(!gl_FrontFacing)n=-n;vec3 eye=forward;vec3 r=reflect(-eye,n);float key=max(0.,dot(n,normalize(vec3(-.5,.85,.55))));float fill=max(0.,dot(n,normalize(vec3(.65,.4,-.75))));float soft=pow(max(0.,dot(r,normalize(vec3(-.65,.9,.42)))),9.);float strip=pow(max(0.,dot(r,normalize(vec3(.7,.7,-.45)))),19.);float sky=smoothstep(-.28,.65,r.y);float rim=pow(1.-abs(dot(n,eye)),3.);float pat=sin(P.x*137.1+sin(P.y*211.3)*2.)*sin(P.z*203.1+P.x*53.8)*.008;vec3 base=vec3(.105,.115,.114)+T;vec3 metal=base*(.48+key*.41+fill*.20)+vec3(.10,.12,.125)*sky+vec3(.70,.73,.72)*soft+vec3(.34,.37,.39)*strip+rim*.055+pat;vec3 matte=vec3(.54,.54,.53)*(.38+.68*key+.22*fill)+T+pat;gl_FragColor=vec4(mix(metal,matte,clay),1.);}';
 window.addEventListener('error',e=>{err.hidden=false;err.textContent='3D renderer: '+e.message});
 function sh(type,src){let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
 let prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,vert));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,frag));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);
 let pa=gl.getAttribLocation(prog,'p'),na=gl.getAttribLocation(prog,'n'),ta=gl.getAttribLocation(prog,'tone'),un={};for(let x of ['right','up','forward','aspect','shift','zoom','clay','wire'])un[x]=gl.getUniformLocation(prog,x);
 function buf(data){let b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);return b}
 let b=buf(verts),l=buf(lines),floor=[];for(let i=-6;i<=6;i++){let q=i*.25;floor.push(-1.5,-.762,q,1.5,-.762,q,q,-.762,-1.5,q,-.762,1.5)}let g=buf(floor);
 let yaw=-.34,pitch=.10,zoom=.97,pan=[0,0],wire=false,clay=false,spin=false,grid=false,dirty=true,last=0;
 const $=id=>document.getElementById(id), mark=()=>dirty=true;
 function attrs(data,line=false){gl.bindBuffer(gl.ARRAY_BUFFER,data);gl.enableVertexAttribArray(pa);gl.vertexAttribPointer(pa,3,gl.FLOAT,false,line?12:28,0);if(line){gl.disableVertexAttribArray(na);gl.vertexAttrib3f(na,0,1,0);gl.disableVertexAttribArray(ta);gl.vertexAttrib1f(ta,0)}else{gl.enableVertexAttribArray(na);gl.vertexAttribPointer(na,3,gl.FLOAT,false,28,12);gl.enableVertexAttribArray(ta);gl.vertexAttribPointer(ta,1,gl.FLOAT,false,28,24)}}
 function draw(){let f=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)],r=[Math.cos(yaw),0,-Math.sin(yaw)],u=norm(cross(f,r)),ar=canvas.width/canvas.height;gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(.945,.945,.94,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.uniform3fv(un.right,r);gl.uniform3fv(un.up,u);gl.uniform3fv(un.forward,f);gl.uniform2f(un.aspect,Math.min(1,1/ar),Math.min(1,ar));gl.uniform2fv(un.shift,pan);gl.uniform1f(un.zoom,zoom);gl.uniform1f(un.clay,clay?1:0);gl.uniform1f(un.wire,0);attrs(b);if(wire)gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1,1);gl.drawArrays(gl.TRIANGLES,0,verts.length/7);gl.disable(gl.POLYGON_OFFSET_FILL);if(wire){gl.uniform1f(un.wire,1);attrs(l);gl.drawArrays(gl.LINES,0,lines.length/3)}if(grid){gl.uniform1f(un.wire,1);attrs(g);gl.drawArrays(gl.LINES,0,floor.length/3)}dirty=false}
 function fit(){let rect=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);if(rect.width){canvas.width=Math.round(rect.width*d);canvas.height=Math.round(rect.height*d);mark()}}
 function pressed(id,v){$(id).setAttribute('aria-pressed',String(v))}
 function stop(){spin=false;pressed('horse-spin',false)}
 function view(a,b){yaw=a; pitch=b;pan=[0,0];zoom=.97;stop();mark()}
 $('horse-reset').onclick=()=>{view(-.34,.10);wire=clay=grid=false;for(let k of ['wire','clay','grid'])pressed('horse-'+k,false)};
 $('horse-front').onclick=()=>view(-.34,.10);$('horse-back').onclick=()=>view(PI+.19,.10);$('horse-side').onclick=()=>view(0,.07);$('horse-top').onclick=()=>view(0,1.45);
 $('horse-spin').onclick=()=>{spin=!spin;pressed('horse-spin',spin);mark()};$('horse-wire').onclick=()=>{wire=!wire;pressed('horse-wire',wire);mark()};$('horse-clay').onclick=()=>{clay=!clay;pressed('horse-clay',clay);mark()};$('horse-grid').onclick=()=>{grid=!grid;pressed('horse-grid',grid);mark()};
 let pts=new Map(),prior=null;function local(e){let r=canvas.getBoundingClientRect();return [2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height]}
 function zoomAt(v,x,y){let old=zoom;zoom=clamp(zoom*v,.5,16);let ratio=zoom/old;pan=[x+(pan[0]-x)*ratio,y+(pan[1]-y)*ratio];mark()}
 canvas.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();let [x,y]=local(e);zoomAt(Math.exp(-e.deltaY*.009),x,y)},{passive:false});
 canvas.addEventListener('pointerdown',e=>{stop();canvas.setPointerCapture(e.pointerId);pts.set(e.pointerId,local(e));prior=null});
 canvas.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId))return;let old=pts.get(e.pointerId),cur=local(e);pts.set(e.pointerId,cur);if(pts.size===1){if(e.shiftKey||e.buttons===2){pan=add(pan,sub(cur,old))}else{yaw-=(cur[0]-old[0])*2.6;pitch=clamp(pitch-(cur[1]-old[1])*2,-1.5,1.5)}}else{let [a,b]=[...pts.values()],m=mix(a,b,.5),d=Math.hypot(...sub(a,b));if(prior){pan=add(pan,sub(m,prior.m));zoomAt(d/Math.max(.001,prior.d),...m)}prior={m,d}}mark()});
 for(let event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{pts.delete(e.pointerId);prior=null});
 canvas.addEventListener('contextmenu',e=>e.preventDefault());canvas.addEventListener('keydown',e=>{let got=true;if(e.key==='ArrowLeft')yaw-=.12;else if(e.key==='ArrowRight')yaw+=.12;else if(e.key==='ArrowUp')pitch=clamp(pitch+.12,-1.5,1.5);else if(e.key==='ArrowDown')pitch=clamp(pitch-.12,-1.5,1.5);else if(e.key==='+')zoomAt(1.12,0,0);else if(e.key==='-')zoomAt(.89,0,0);else got=false;if(got){e.preventDefault();stop();mark()}});
 $('horse-full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('horse-lab').requestFullscreen()}catch{ $('horse-lab').classList.toggle('expanded');fit()}};document.addEventListener('fullscreenchange',fit);
 new ResizeObserver(fit).observe(canvas);fit();requestAnimationFrame(function tick(t){if(spin){yaw+=Math.min(.05,(t-last)/1000||0)*.35;mark()}last=t;if(dirty&&canvas.width)draw();requestAnimationFrame(tick)});
}
