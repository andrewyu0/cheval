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
// V2 hand-reconstructed sectional surfaces. Coordinates are interpreted from
// the same AIC cast in the project's seven reference views, with Houston dimensions.
const bevel=(s,p)=>Math.sign(s)*Math.pow(Math.abs(s),p);
function localBasis(n){n=norm(n);let u=norm(cross([0,1,0],n)),v=norm(cross(n,u));return [u,v,n]}
function layerPoint(c,u,v,n,q,z=0){return add(c,add(mul(u,q[0]),add(mul(v,q[1]),mul(n,z))))}
function closedSpline(rows,t){let k=t*rows.length,i=Math.floor(k)%rows.length,e=k-Math.floor(k);return rows[i].map((_,j)=>cat(rows[(i+rows.length-1)%rows.length][j],rows[i][j],rows[(i+1)%rows.length][j],rows[(i+2)%rows.length][j],e))}
// Beveled, planar annular faces with true open cavities: unlike V1's round tubes.
function castFrame(c,axis,outer,inner,depth,tone=.005){
 let [u,v,n]=localBasis(axis);
 const profiles=[[-depth*.5,0.04],[-depth*.45,0],[depth*.39,0],[depth*.50,.07],[depth*.50,.92],[depth*.40,1],[-depth*.40,1],[-depth*.50,.94],[-depth*.50,.04]];
 for(let k=0;k<profiles.length-1;k++){
  const a=profiles[k],b=profiles[k+1];
  surface((s,t)=>{let [z,r]=mix(a,b,s),p=mix(closedSpline(outer,t),closedSpline(inner,t),r);return layerPoint(c,u,v,n,p,z)},5,112,tone+(k===5?-.025:0),true);
 }
}
function castDisc(c,axis,r,depth,tone=-.02,r2=r){
 let [u,v,n]=localBasis(axis);
 const rows=[[-depth/2,0.88],[-depth*.37,.98],[-depth*.25,1],[depth*.25,1],[depth*.42,.96],[depth*.5,.83]];
 for(let j=0;j<rows.length-1;j++){
  const a=rows[j],b=rows[j+1];surface((s,t)=>{let [z,k]=mix(a,b,s),q=TAU*t;return layerPoint(c,u,v,n,[r*k*Math.cos(q),r2*k*Math.sin(q)],z)},4,80,tone,true);
 }
 for(let s of [-1,1])for(let j=0;j<80;j++){let a=TAU*j/80,b=TAU*(j+1)/80,z=s*depth*.5;tri(layerPoint(c,u,v,n,[0,0],z),layerPoint(c,u,v,n,[.84*r*Math.cos(a),.84*r2*Math.sin(a)],z),layerPoint(c,u,v,n,[.84*r*Math.cos(b),.84*r2*Math.sin(b)],z),null,null,null,tone);}
}
function thickPatch(fn,U,V,offset,tone=.0){
 const back=(u,v)=>add(fn(u,v),offset);
 surface(fn,U,V,tone);surface((u,v)=>back(u,1-v),U,V,tone-.015);
 for(let i=0;i<U;i++) for(let t of [0,1])quad(fn(i/U,t),fn((i+1)/U,t),back((i+1)/U,t),back(i/U,t),tone-.015);
 for(let j=0;j<V;j++) for(let s of [0,1])quad(fn(s,j/V),fn(s,(j+1)/V),back(s,(j+1)/V),back(s,j/V),tone-.015);
}
// Compact six-sided heavy bronze base: broad back, clipped front corners.
// The raked upper face is visibly part of the same casting.
const baseOutline=[[-.53,-.37],[.31,-.40],[.47,-.24],[.47,.23],[.28,.43],[-.25,.46],[-.53,.31]];
let bottom=baseOutline.map(([x,z])=>[x,0,z]),top=baseOutline.map(([x,z],i)=>[x,.14+.055*Math.max(0,-x)+.045*Math.max(0,z),z]);
prism(bottom,top,-.012);
// A broad asymmetric triangular plinth web, not a pair of detached sticks.
poly([[-.50,.145,-.34],[.21,.14,-.36],[.23,.16,.31],[-.30,.17,.37],[-.20,.69,-.27],[-.13,.61,.05],[-.10,.37,.24],[-.34,.40,-.06]],[[0,1,4],[0,4,7,3],[1,2,6,5,4],[2,3,7,6],[4,5,6,7],[0,3,2,1]],-.005);
// Recessed saddle on the pedestal underneath the forward connecting arm.
capLoft([[-.23,.18,.17,.03,.24],[-.12,.23,.16,.064,.26],[.03,.26,.105,.105,.28],[.14,.19,.07,.06,.28]],.005,.57);
// Rear bell/cowling: oval mouth faces diagonally left and toward near side;
// the outer opening is genuinely unfilled, with a lipped interior wall.
const hoodRows=[
 [-.49,.91,.17,.386,.365,-.62,-.12,.77],
 [-.34,1.045,.075,.401,.350,-.48,-.26,.83],
 [-.15,1.145,-.035,.375,.28,-.34,-.34,.88],
 [.035,1.245,-.12,.289,.184,-.15,-.48,.86],
 [.15,1.255,-.08,.218,.12,-.03,-.51,.86],
];
function hood(s,t,inside=false){
 let [x,y,z,w,h,nx,ny,nz]=spline(hoodRows,s),[u,v,n]=localBasis([nx,ny,nz]),a=(-.49+t*(PI+1.42)),b=inside?.038:0;
 // subtle asymmetry: thick right/lower shell forms the tapered drooping corner
 const radial=1+.025*Math.cos(3*a+.2),q=[(w-b)*Math.cos(a)*radial,(h-b)*Math.sin(a)];
 let pt=layerPoint([x,y,z],u,v,n,q,inside?-.015:0);
 return pt;
}
surface((s,t)=>hood(s,t),66,104,.008);surface((s,t)=>hood(s,1-t,true),66,104,-.045);
for(let j=0;j<104;j++){let u=j/104,v=(j+1)/104;quad(hood(0,u),hood(0,v),hood(0,v,true),hood(0,u,true),.006);quad(hood(1,u),hood(1,u,true),hood(1,v,true),hood(1,v),-.013)}
for(let j=0;j<66;j++)for(let t of [0,1])quad(hood(j/66,t),hood((j+1)/66,t),hood((j+1)/66,t,true),hood(j/66,t,true),-.02);
// Massive reverse shield under the cowling; continuous curved silhouette from
// the rear elliptical shoulder to the pedestal. Concavity is physically lofted.
// Broad reverse face sculpted in the x/y silhouette, bowing into depth.
const shieldRows=[
 [-.755,.91,-.35,-.13,1.10,-.315],
 [-.690,.72,-.40,-.11,.80,-.33],
 [-.54,.48,-.39,-.20,.55,-.31],
 [-.38,.28,-.35,-.16,.31,-.29],
 [-.31,.175,-.34,-.09,.17,-.28]
];
function shield(s,t){
 let r=spline(shieldRows,s),a=r.slice(0,3),b=r.slice(3),p=mix(a,b,t);
 p[2]-=.095*Math.sin(PI*t)*(.55+.45*Math.sin(PI*s));
 p[1]-=.035*Math.sin(PI*t)*(1-s);
 return p;
}
thickPatch(shield,64,64,[.023,.005,.04],.006);
// Connect rear upper face to the cowling using a curved rolled shoulder;
// the seam is a geometric surface, not a free-hanging edge.
thickPatch((s,t)=>{let a=shield(0,t),b=hood(.22+.68*t,.86);let p=mix(a,b,s);p[2]-=.026*Math.sin(PI*s);return p},38,64,[.028,-.009,.018],-.002);
// Near-side broad swept blade cast into the pedestal.
let bladeA=[[-.82,.79,.27],[-.65,.91,.335],[.23,.235,.41],[.19,.155,.35],[.034,.15,.23]];
let bladeB=bladeA.map(([x,y,z],i)=>[x+.018,y+.012,z-(i<2?.115:.095)]);
prism(bladeB,bladeA,.008);
// In the same oblique plane as the rear cowling mouth, a recessed thick
// flywheel with a flat cast rim and three unequal, curved/block-like spokes.
const rear=[-.49,.91,.17],ax=[-.62,-.12,.77],[ru,rv,rn]=localBasis(ax),rc=add(rear,mul(rn,-.045));
const circle=(r,ry=r)=>Array.from({length:12},(_,i)=>[r*Math.cos(i*TAU/12),ry*Math.sin(i*TAU/12)]);
castFrame(rc,ax,circle(.315,.307),circle(.245,.238),.13,.005);
castDisc(add(rc,mul(rn,-.083)),ax,.243,.06,-.065,.238);
let hub=add(add(rc,mul(rv,-.054)),mul(ru,-.035));
for(let j=0;j<3;j++){let a=[.22,2.35,4.65][j],q=add(mul(ru,Math.cos(a)),mul(rv,Math.sin(a))),p=add(rc,mul(rn,.015));rod(add(hub,mul(rn,.016)),add(p,mul(q,.247)),.044,.069,.053,.039,-.005,.17);}
castDisc(add(hub,mul(rn,.055)),ax,.083,.12,.012);
// Upper head: an open, asymmetric spoon-like casting, not a closed wedge.
// The angled opening faces toward nose and slightly upward. Inner concavity
// is a separately shaped surface, joining a thick elliptical/faceted lip.
const hn=norm([.81,.56,.055]),hu=[0,0,1],hv=norm(cross(hu,hn)); // hv =(-.56,.81,0)
const headOuter=[
 [.105,1.235,-.034,.024,.026],[.185,1.275,-.043,.18,.19],[.345,1.295,-.018,.284,.218],[.48,1.242,.007,.31,.237],[.57,1.21,.016,.288,.220]
];
function head(s,t,inner=false){
 let [x,y,z,w,h]=spline(headOuter,s),a=TAU*t;
 // Radius reduction and controlled displacement along the bowl axis create
 // its concave inner wall; same angular correspondence protects thickness.
 let k=inner?1-.2*Math.pow(s,.5):1;
 if(inner){x+=.09*Math.pow(1-s,1.6);y+=.035*Math.pow(1-s,1.6);}
 let q=[w*k*1.04*superc(Math.cos(a),.83)*(1+.045*Math.sin(a)),h*k*1.04*superc(Math.sin(a),.78)];
 let pt=add([x,y,z],add(mul(hu,q[0]),mul(hv,q[1])));
 pt[0]+=.083*s+.052*Math.cos(a)*Math.sin(a)*s+.015*Math.sin(2*a)*s;
 pt[1]+=.035*Math.sin(PI*s)+.055*Math.cos(a)*s+.016*Math.sin(2*a)*s;
 return pt;
}
surface((s,t)=>head(s,t),62,104,.012,true);
// The inner cavity uses one uninterrupted parabolic bowl, with no
// intersecting floor patch. Its rim matches the interior lip exactly.
const apertureC=[.653,1.21,.016];
function bowl(r,t){const q=sub(head(1,t,true),apertureC);return add(apertureC,add(mul(q,r),mul(hn,-.125*(1-r*r))))}
surface((s,t)=>bowl(s,1-t),62,104,-.025,true);
surface((s,t)=>{let a=head(1,t),b=head(1,t,true);let p=mix(a,b,s);return add(p,mul(hn,.015*Math.sin(PI*s)))},12,104,.013,true);
for(let j=0;j<104;j++)tri([.105,1.235,-.034],head(0,j/104,false),head(0,(j+1)/104,false),null,null,null,-.005);
// Fulcrum forms beneath upper shell. Neck consists of a deep faceted core
// with a trapezoidal web, curved lower housing and asymmetric center pieces.
poly([[.10,.84,-.20],[.47,.80,-.205],[.465,1.035,-.16],[.28,1.14,-.10],[.12,.81,.16],[.48,.82,.16],[.465,1.024,.17],[.26,1.11,.15]],[[0,1,2,3],[4,7,6,5],[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0]],-.035);
const nearOuter=[[-.26,-.13],[-.255,.085],[-.16,.195],[.02,.218],[.205,.16],[.247,.045],[.222,-.145],[.09,-.195],[-.13,-.199]];
const nearInner=[[-.184,-.085],[-.182,.069],[-.107,.138],[.02,.147],[.14,.109],[.165,.038],[.143,-.093],[.059,-.124],[-.082,-.126]];
const farOuter=[[-.245,-.125],[-.26,.035],[-.19,.171],[-.03,.218],[.13,.198],[.237,.092],[.252,-.074],[.155,-.185],[-.06,-.204]];
const farInner=[[-.166,-.087],[-.178,.022],[-.126,.121],[-.018,.151],[.087,.137],[.16,.059],[.163,-.05],[.109,-.12],[-.037,-.136]];
for(const z of [-1,1]){
 const axis=norm([z===1?.10:.29,.028,z]),c=[z===1?.318:.270,.958,z*.195],[u,v,n]=localBasis(axis);
 castFrame(c,axis,z===1?nearOuter:farOuter,z===1?nearInner:farInner,.163,.011);
 castDisc(add(c,mul(n,-.047)),axis,.153,.066,-.047,.144);
 castDisc(add(c,mul(n,.032)),axis,.107,.108,-.004,.101);
 // forward arm: near side steep and rooted into saddle, reverse side diagonal.
 const pivot=add(c,add(mul(v,.041),mul(n,.127)));
 if(z===1){
  rod([-.06,.24,.296],pivot,.064,.074,.060,.056,.009,.23);
  castDisc(pivot,axis,.067,.020,.016);
 }else{
  rod([-.26,.47,-.375],pivot,.079,.061,.057,.056,.01,.23);
  castDisc(pivot,axis,.062,.022,.006);
  // thick triangular driving block in the reverse / nose-favorite view
  poly([[.23,.83,-.34],[.40,.83,-.34],[.48,.93,-.35],[.39,1.07,-.32],[.24,.99,-.31],[.33,.88,-.41]],[[0,1,2,3,4],[0,5,1],[1,5,2],[2,5,3],[3,5,4],[4,5,0]],.005);
 }
}
// Distinct triangular driver forms between cheeks: folded, angled planes.
poly([[.26,.88,.14],[.47,.82,.27],[.46,1.06,.29],[.33,1.12,.14],[.51,.95,.08],[.51,.79,.05]],[[0,1,2,3],[1,5,4,2],[2,4,3],[0,3,4,5],[0,5,1]],-.012);
// Pendant at the front curves into an almost hemispherical lower tip; its
// sides bow but the visible medial ridge is a sharp-ish sculpted fold.
const pendantRows=[
 [.56,1.028,.010,.119,.075],[.618,1.004,.017,.141,.082],[.646,.963,.005,.123,.058],[.627,.887,-.006,.085,.047],[.576,.849,-.014,.046,.038]
];
function pendant(s,t){let [x,y,z,w,d]=spline(pendantRows,s),a=TAU*t;return [x+d*superc(Math.cos(a),.62),y+.015*Math.sin(a)*Math.sin(PI*s),z+w*superc(Math.sin(a),.69)]}
surface(pendant,42,76,-.002,true);for(let s of [0,1])for(let j=0;j<76;j++)tri(spline(pendantRows,s).slice(0,3),pendant(s,j/76),pendant(s,(j+1)/76),null,null,null,-.012);
ellipsoid([.581,.849,-.015],[.048,.050,.055],.010);
// narrow internal gusset visible through the characteristic triangular void.
rod([-.158,.37,-.04],[.21,.866,-.07],.047,.037,.037,.035,-.028,.19);
// Exact published envelope, not a metric scan: independent axes normalized to collection size.
const lo=[Infinity,Infinity,Infinity],hi=lo.map(x=>-x);for(const p of meshPts)for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],p[i]);hi[i]=Math.max(hi[i],p[i])}
const extent=[1.53035,1.4986,.95885],scale=extent.map((e,i)=>e/(hi[i]-lo[i])),center=lo.map((v,i)=>(hi[i]+v)/2);
const verts=[],lines=[];for(const f of faces){const p=f.slice(0,3).map(v=>v.map((n,i)=>(n-center[i])*scale[i])),ns=f.slice(3,6).map(v=>norm(v.map((n,i)=>n/scale[i])));for(let i=0;i<3;i++)verts.push(...p[i],...ns[i],f[6]);for(const [a,b] of [[0,1],[1,2],[2,0]])lines.push(...p[a],...p[b]);}
info.textContent=faces.length.toLocaleString()+' triangles · 153.0 × 149.9 × 95.9 cm (catalogue envelope) · interpreted geometry';
if(!gl){err.hidden=false;err.textContent='WebGL unavailable. Use the original cast photographs below.'}else{
 const vert='precision mediump float;attribute vec3 p,n;attribute float tone;uniform vec3 right,up,forward;uniform vec2 aspect,shift;uniform float zoom;varying vec3 N,P;varying float T;void main(){P=p;N=n;T=tone;vec3 v=vec3(dot(p,right),dot(p,up),dot(p,forward));gl_Position=vec4(v.xy*aspect*zoom+shift,-v.z*.28,1.);}';
 const frag='precision mediump float;uniform vec3 right,up,forward;uniform float clay,wire;varying vec3 N,P;varying float T;void main(){if(wire>.5){gl_FragColor=vec4(wire>1.5?vec3(.88,.90,.88):vec3(.23,.24,.24),wire>1.5?.44:.11);return;}vec3 n=normalize(N);if(!gl_FrontFacing)n=-n;vec3 eye=forward;vec3 r=reflect(-eye,n);float key=max(0.,dot(n,normalize(vec3(-.5,.85,.55))));float fill=max(0.,dot(n,normalize(vec3(.65,.4,-.75))));float soft=pow(max(0.,dot(r,normalize(vec3(-.65,.9,.42)))),9.);float strip=pow(max(0.,dot(r,normalize(vec3(.7,.7,-.45)))),19.);float sky=smoothstep(-.28,.65,r.y);float rim=pow(1.-abs(dot(n,eye)),3.);float pat=sin(P.x*137.1+sin(P.y*211.3)*2.)*sin(P.z*203.1+P.x*53.8)*.008;vec3 base=vec3(.109,.105,.088)+T;float room=pow(max(0.,dot(r,normalize(vec3(-.1,.76,-.64)))),6.);vec3 metal=base*(.54+key*.48+fill*.22)+vec3(.105,.097,.078)*sky+vec3(.79,.76,.69)*soft+vec3(.46,.44,.38)*strip+vec3(.14,.12,.10)*room+rim*.045+pat;vec3 matte=vec3(.54,.54,.53)*(.38+.68*key+.22*fill)+T+pat;gl_FragColor=vec4(mix(metal,matte,clay),1.);}';
 window.addEventListener('error',e=>{err.hidden=false;err.textContent='3D renderer: '+e.message});
 function sh(type,src){let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
 let prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,vert));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,frag));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);
 let pa=gl.getAttribLocation(prog,'p'),na=gl.getAttribLocation(prog,'n'),ta=gl.getAttribLocation(prog,'tone'),un={};for(let x of ['right','up','forward','aspect','shift','zoom','clay','wire'])un[x]=gl.getUniformLocation(prog,x);
 function buf(data){let b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);return b}
 let b=buf(verts),l=buf(lines),floor=[];for(let i=-6;i<=6;i++){let q=i*.25;floor.push(-1.5,-.762,q,1.5,-.762,q,q,-.762,-1.5,q,-.762,1.5)}let g=buf(floor);
 let yaw=-.59,pitch=.10,zoom=.97,pan=[0,0],wire=false,solid=true,clay=false,spin=false,grid=false,dirty=true,last=0;
 const $=id=>document.getElementById(id), mark=()=>dirty=true;
 function attrs(data,line=false){gl.bindBuffer(gl.ARRAY_BUFFER,data);gl.enableVertexAttribArray(pa);gl.vertexAttribPointer(pa,3,gl.FLOAT,false,line?12:28,0);if(line){gl.disableVertexAttribArray(na);gl.vertexAttrib3f(na,0,1,0);gl.disableVertexAttribArray(ta);gl.vertexAttrib1f(ta,0)}else{gl.enableVertexAttribArray(na);gl.vertexAttribPointer(na,3,gl.FLOAT,false,28,12);gl.enableVertexAttribArray(ta);gl.vertexAttribPointer(ta,1,gl.FLOAT,false,28,24)}}
 function draw(){let f=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)],r=[Math.cos(yaw),0,-Math.sin(yaw)],u=norm(cross(f,r)),ar=canvas.width/canvas.height;gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(.955,.947,.925,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.uniform3fv(un.right,r);gl.uniform3fv(un.up,u);gl.uniform3fv(un.forward,f);gl.uniform2f(un.aspect,Math.min(1,1/ar),Math.min(1,ar));gl.uniform2fv(un.shift,pan);gl.uniform1f(un.zoom,zoom);gl.uniform1f(un.clay,clay?1:0);gl.uniform1f(un.wire,0);if(solid){attrs(b);if(wire)gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1,1);gl.drawArrays(gl.TRIANGLES,0,verts.length/7);gl.disable(gl.POLYGON_OFFSET_FILL);}if(wire){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.uniform1f(un.wire,solid?2:1);attrs(l,true);gl.drawArrays(gl.LINES,0,lines.length/3);gl.disable(gl.BLEND)}if(grid){gl.uniform1f(un.wire,1);attrs(g,true);gl.drawArrays(gl.LINES,0,floor.length/3)}dirty=false}
 function fit(){let rect=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);if(rect.width){canvas.width=Math.round(rect.width*d);canvas.height=Math.round(rect.height*d);mark()}}
 function pressed(id,v){$(id).setAttribute('aria-pressed',String(v))}
 function stop(){spin=false;pressed('horse-spin',false)}
 function view(a,b){yaw=a; pitch=b;pan=[0,0];zoom=.97;stop();mark()}
 $('horse-reset').onclick=()=>{view(-.59,.10);wire=clay=grid=false;solid=true;pressed('horse-surface',true);for(let k of ['wire','clay','grid'])pressed('horse-'+k,false)};
 $('horse-front').onclick=()=>view(-.59,.10);$('horse-back').onclick=()=>view(PI+.30,.12);$('horse-side').onclick=()=>view(.10,.07);$('horse-top').onclick=()=>view(.91,1.38);
 $('horse-favorite').onclick=()=>{view(2.16,-.14);zoom=2.65;pan=[.02,-.94];mark()};$('horse-scoop').onclick=()=>view(1.32,.23);
 $('horse-spin').onclick=()=>{spin=!spin;pressed('horse-spin',spin);mark()};$('horse-surface').onclick=()=>{solid=!solid;pressed('horse-surface',solid);pressed('horse-wire',wire);mark()};$('horse-wire').onclick=()=>{wire=!wire;pressed('horse-surface',solid);pressed('horse-wire',wire);mark()};$('horse-clay').onclick=()=>{clay=!clay;pressed('horse-clay',clay);mark()};$('horse-grid').onclick=()=>{grid=!grid;pressed('horse-grid',grid);mark()};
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
