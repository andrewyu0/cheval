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
function castFrame(c,axis,outer,inner,depth,tone=.005,rounded=false){
 let [u,v,n]=localBasis(axis);
 const profiles=rounded?[[-depth*.5,.04],[-depth*.40,0],[depth*.22,0],[depth*.40,.08],[depth*.50,.25],[depth*.54,.48],[depth*.49,.73],[depth*.36,.93],[depth*.21,1],[-depth*.40,1],[-depth*.50,.94],[-depth*.50,.04]]:[[-depth*.5,0.04],[-depth*.45,0],[depth*.39,0],[depth*.50,.07],[depth*.50,.92],[depth*.40,1],[-depth*.40,1],[-depth*.50,.94],[-depth*.50,.04]];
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
const baseOutline=[[-.53,-.37],[.33,-.42],[.46,-.25],[.43,.26],[.25,.46],[-.26,.46],[-.54,.29]];
let bottom=baseOutline.map(([x,z])=>[x,0,z]),top=baseOutline.map(([x,z],i)=>[x,.14+.060*Math.max(0,-x)+.064*Math.max(0,z),z]);
prism(bottom,top,-.012);
// A broad asymmetric triangular plinth web, not a pair of detached sticks.
poly([[-.50,.145,-.34],[.21,.14,-.36],[.23,.16,.31],[-.30,.17,.37],[-.20,.69,-.27],[-.13,.61,.05],[-.10,.37,.24],[-.34,.40,-.06]],[[0,1,4],[0,4,7,3],[1,2,6,5,4],[2,3,7,6],[4,5,6,7],[0,3,2,1]],-.005);
// Recessed saddle on the pedestal underneath the forward connecting arm.
capLoft([[-.23,.18,.17,.03,.24],[-.12,.23,.16,.064,.26],[.03,.26,.105,.105,.28],[.14,.19,.07,.06,.28]],.005,.57);
// Rear bell/cowling: oval mouth faces diagonally left and toward near side;
// the outer opening is genuinely unfilled, with a lipped interior wall.
const hoodRows=[
 [-.49,.91,.135,.386,.338,-.66,-.35,.665],
 [-.34,1.035,.070,.402,.315,-.59,-.41,.69],
 [-.15,1.145,-.062,.380,.268,-.48,-.44,.76],
 [.018,1.245,-.11,.278,.168,-.38,-.45,.81],
 [.127,1.262,-.075,.159,.073,-.06,-.44,.90],
];
function hood(s,t,inside=false){
 let [x,y,z,w,h,nx,ny,nz]=spline(hoodRows,s),[u,v,n]=localBasis([nx,ny,nz]),a=(-.64+t*(4.08-.46*s+.64)),b=inside?.038:0;
 // subtle asymmetry: thick right/lower shell forms the tapered drooping corner
 const radial=1+.025*Math.cos(3*a+.2),q=[(w-b)*Math.cos(a)*radial,(h-b)*Math.sin(a)];
 let pt=layerPoint([x,y,z],u,v,n,q,inside?-.015:0);
 return pt;
}
surface((s,t)=>hood(s,t),66,104,.008);surface((s,t)=>hood(s,1-t,true),66,104,-.045);
for(let j=0;j<104;j++){let u=j/104,v=(j+1)/104;quad(hood(0,u),hood(0,v),hood(0,v,true),hood(0,u,true),.006);quad(hood(1,u),hood(1,u,true),hood(1,v,true),hood(1,v),-.013)}
for(let j=0;j<66;j++)for(let t of [0,1])quad(hood(j/66,t),hood((j+1)/66,t),hood((j+1)/66,t,true),hood(j/66,t,true),-.02);
// V5: the near-side cowling is not simply a cutaway cylinder. In
// the project's matched side reference its lower side is one broad, tapered bronze
// web flowing down towards the diagonal blade and up behind the cheek. Use
// the exact lower edge of the hood as the upper boundary of the joining mass.
const bellyRows=[
 [-.484,.650,.266],[-.375,.535,.306],[-.229,.407,.317],
 [-.100,.302,.313],[.006,.312,.283],[.135,.671,.214],[.228,.905,.151]
];
function belly(s,t){
 let top=hood(s,0),bottom=spline(bellyRows,s),tangent=norm(sub(top,hood(s,.006)));
 let ca=add(top,mul(tangent,Math.min(.17,Math.hypot(...sub(top,bottom))*.36))),cb=add(bottom,[.025,.09,.012]),u=1-t;
 let p=add(add(mul(top,u*u*u),mul(ca,3*u*u*t)),add(mul(cb,3*u*t*t),mul(bottom,t*t*t)));
 p[2]+=(.026+.045*Math.sin(PI*s))*Math.pow(Math.sin(PI*t),2);
 p[0]-=.021*(1-s)*Math.pow(Math.sin(PI*t),2);
 return p;
}
thickPatch(belly,66,70,[.032,.007,-.067],.009);
// Volume behind the visible near-side web forms the broad central core.
// Sections run from the diagonal support/plinth to the heel of the cowl,
// then taper up into the lower cheek. Deliberately stop before the rear
// flywheel mouth; the deliberate triangular lower reverse gap remains.
const coreRows=[
 [-.245,.424,.025,.101,.139],
 [-.204,.515,.020,.154,.190],
 [-.134,.655,.010,.196,.203],
 [-.040,.790,-.010,.236,.224],
 [.035,.933,-.006,.230,.221],
 [.153,1.043,-.021,.166,.161],
 [.216,1.125,-.028,.113,.116]
];
function core(s,t){
 let [x,y,z,w,d]=spline(coreRows,s),a=TAU*t,c=Math.cos(a),q=Math.sin(a);
 return [x+w*superc(c,.45)+.021*Math.sin(PI*s)*q,
 y+.024*Math.sin(PI*s)*c,
 z+d*superc(q,.51)];
}
surface(core,70,84,-.008,true);
for(let t of [0,1])for(let j=0;j<84;j++)tri(spline(coreRows,t).slice(0,3),core(t,j/84),core(t,(j+1)/84),null,null,null,-.008);
// The front side cowl joins to the massive behind-frame saddle without
// closing the frame-and-shaft recess; body rises behind, rather than through,
// the opening in the annular cheek.
const saddleRows=[
 [.100,.832,.025,.125,.128],
 [.171,.930,.012,.161,.159],
 [.258,1.008,.005,.139,.156],
 [.352,1.047,-.005,.121,.142],
 [.413,1.042,-.011,.082,.096]
];
function cheekSaddle(s,t){
 let [x,y,z,h,w]=spline(saddleRows,s),a=TAU*t;
 return [x,y+h*superc(Math.cos(a),.43),z+w*superc(Math.sin(a),.62)];
}
surface(cheekSaddle,52,76,-.020,true);
for(let t of [0,1])for(let j=0;j<76;j++)tri(spline(saddleRows,t).slice(0,3),cheekSaddle(t,j/76),cheekSaddle(t,(j+1)/76),null,null,null,-.020);
// A broad reverse shield sharing the lower-rear edge of the hood.
// The top boundary is the hood itself, in a single interpolated surface.
function shield(s,t){
 let a=hood(.02+.82*s,1),b=[-.35+.20*s,.185,-.33+.075*s],p=mix(a,b,t);
 p[0]-=.085*Math.sin(PI*t)*(1-s);p[2]-=.19*Math.pow(Math.sin(PI*t),.8);
 p[1]-=.045*Math.sin(PI*t)*s;
 return p;
}
thickPatch(shield,64,78,[.026,-.003,.023],.008);
// Asymmetric solid trailing cap / rear contour rooted in the base. This is
// the sculpted reverse plane visible in supplied references 1 and 2.
const reverseCapRows=[[-.815,.83,-.09],[-.70,.66,-.18],[-.53,.40,-.27],[-.38,.17,-.34]];
thickPatch((s,t)=>{
 let top=shield(0,s),back=spline(reverseCapRows,s);let p=mix(back,top,t);
 p[2]-=.04*Math.sin(PI*t)*Math.sin(PI*s);return p;
},45,48,[.026,.005,.018],-.007);
// Broad cast blade: shaped sections give a folded bright rim and a wide
// uninterrupted oblique face that crosses the flywheel and widens at base.
const bladeRows=[[-.74,.81,.24,.103,.059],[-.53,.61,.31,.108,.075],[-.24,.38,.35,.129,.085],[.05,.18,.35,.174,.074]];
function blade(s,t){let [x,y,z,w,d]=spline(bladeRows,s),n=norm([.73,-.68,.14]),u=norm(cross(n,[0,0,1])),v=norm(cross(n,u)),q=TAU*t;
 return add([x,y,z],add(mul(u,w*superc(Math.cos(q),.17)),mul(v,d*superc(Math.sin(q),.15))));
}
surface(blade,52,54,.010,true);
for(let q of [0,1])for(let j=0;j<54;j++)tri(spline(bladeRows,q).slice(0,3),blade(q,j/54),blade(q,(j+1)/54),null,null,null,-.003);
// In the same oblique plane as the rear cowling mouth, a recessed thick
// flywheel with a flat cast rim and three unequal, curved/block-like spokes.
const rear=[-.49,.91,.135],ax=[-.66,-.35,.665],[ru,rv,rn]=localBasis(ax),rc=add(rear,mul(rn,-.065));
const circle=(r,ry=r)=>Array.from({length:16},(_,i)=>[r*Math.cos(i*TAU/16),ry*Math.sin(i*TAU/16)]);
castFrame(rc,ax,circle(.308,.298),circle(.234,.224),.194,.006,true);
castDisc(add(rc,mul(rn,-.095)),ax,.237,.068,-.063,.226);
let hub=add(add(rc,mul(rv,-.069)),mul(ru,-.051));
function gearBar(a,b,w0,w1,d0,d1,tone){rod(layerPoint(rc,ru,rv,rn,a,.006),layerPoint(rc,ru,rv,rn,b,.034),w0,w1,d0,d1,tone,.12)}
gearBar([-.19,.12],[.125,.07],.067,.057,.057,.06,-.002);
gearBar([-.05,-.08],[.18,-.112],.052,.043,.055,.045,-.018);
gearBar([-.16,-.04],[-.205,.161],.051,.068,.048,.055,-.008);
castDisc(add(hub,mul(rn,.055)),ax,.087,.11,.012);
// Lower rear heel beneath the wheel: a thick curved continuation of the
// rear bell and blade. The wall begins on the *lower* outer annulus only,
// so the original open wheel recess and spokes remain visually accessible.
function rearHeel(s,t){
 let a=-2.70+2.05*s,ringPoint=layerPoint(rc,ru,rv,rn,[.305*Math.cos(a),.294*Math.sin(a)],-.052);
 let b=spline(bladeRows,.08+.57*s).slice(0,3),p=mix(ringPoint,b,t);
 p[0]-=.046*Math.sin(PI*t)*(1-s);
 p[2]-=.054*Math.sin(PI*t)+.07*t;
 return p;
}
thickPatch(rearHeel,44,46,[.040,-.025,-.035],-.008);
// Deep asymmetric folded upper head. Points are measured as qualitative
// silhouette landmarks in the same-cast side and frontal photographs: the
// outer lip is NOT planar, its near wall is broad, its far wall thin.
const outerLip=[
 [.470,1.315,.306],[.327,1.414,.266],[.185,1.487,.167],[.107,1.487,.011],
 [.163,1.478,-.149],[.272,1.407,-.252],[.445,1.322,-.290],[.596,1.242,-.239],
 [.711,1.181,-.152],[.779,1.143,.013],[.710,1.151,.201],[.603,1.223,.302]
];
// One continuous shell with thickness: every interior point is evaluated
// along the identical radial ray as the outer face. The two cannot cross.
// The near (+z) wall is deliberately thicker; the far lip is narrower.
const bowlCenter=[.501,1.330,-.016],bn=norm([.77,.635,0]),bu=[0,0,1],bv=norm(cross(bu,bn));
function radial(t){let q=sub(add(closedSpline(outerLip,t),[.046,.023,0]),bowlCenter);return [dot(q,bu),dot(q,bv),dot(q,bn)]}
function outerNormalDepth(r,t){let [z,h,x]=radial(t);return -.350+(x+.350)*r*r;}
function innerR(t){let a=t*TAU;return .85-.10*Math.max(0,Math.cos(a))+.035*Math.max(0,-Math.cos(a));}
function shellAtRaw(r,t,inner=false){let [z,h,n]=radial(t),q=inner?r*innerR(t):r+.135*Math.sin(PI*r);
 let dep=inner?(-.086+(n+.086)*r*r+.012):outerNormalDepth(r,t);
 // very broad gently off-center valley: no conical pinch or separate floor.
 if(inner)dep+=.019*(1-r*r)*r*Math.cos(TAU*t+.45);
 return add(bowlCenter,add(mul(bu,z*q),add(mul(bv,h*q),mul(bn,dep))));
}
// V4: rotate the entire crown about its own center, preserving all
// shared rim points; opening faces reverse/front, so the near-side reference
// shows the uninterrupted convex outer plane instead of a visible basin.
function crownTurn(p){let q=sub(p,bowlCenter),c=Math.cos(.69),s=Math.sin(.69);
 return add(bowlCenter,[q[0]*c+q[2]*s,q[1],-q[0]*s+q[2]*c]);
}
function shellAt(r,t,inner=false){return crownTurn(shellAtRaw(r,t,inner))}
surface((r,t)=>shellAt(.025+.975*r,t),72,128,.015,true);
surface((r,t)=>shellAt(.025+.975*r,1-t,true),72,128,-.061,true);
const shellBack=crownTurn(add(bowlCenter,mul(bn,-.350))),shellFloor=crownTurn(add(bowlCenter,mul(bn,-.074)));
for(let j=0;j<128;j++){
 let a=j/128,b=(j+1)/128;
 tri(shellBack,shellAt(.025,a),shellAt(.025,b),mul(bn,-1),mul(bn,-1),mul(bn,-1),.013);
 tri(shellFloor,shellAt(.025,b,true),shellAt(.025,a,true),bn,bn,bn,-.061);
}
surface((s,t)=>{let a=shellAt(1,t),b=shellAt(1,t,true),p=mix(a,b,s);
 return add(p,mul(sub(crownTurn(add(bowlCenter,bn)),bowlCenter),.006*Math.sin(PI*s)));
},16,128,.017,true);
// V4: separate the face components. The transverse lower bridge is short
// and set behind the cheek opening; its front face is a thin raked plane,
// not the inflated continuous block in V3. The triangular fins have their
// own surfaces so the negative spaces between the hook and frame stay legible.
const bridgeRows=[
 [.238,.852,-.208,.048,.083],[.331,.880,-.112,.071,.092],[.382,.885,.0,.070,.071],[.339,.874,.112,.052,.083],[.276,.857,.206,.047,.083]
];
function bridge(s,t){let [x,y,z,d,h]=spline(bridgeRows,s),a=TAU*t;
 return [x+d*superc(Math.cos(a),.32)+.009*Math.sin(a),y+h*superc(Math.sin(a),.23),z];
}
surface(bridge,42,52,-.016,true);
for(let t of [0,1])for(let j=0;j<52;j++)tri(spline(bridgeRows,t).slice(0,3),bridge(t,j/52),bridge(t,(j+1)/52),null,null,null,-.013);
// The underside rail is a shallow bow with a beveled edge and an open
// tapered gap above it; distinct from the pendulous hook.
thickPatch((u,v)=>{let z=-.183+.366*v,x=.415-.040*Math.sin(PI*v)+.020*u,y=.813+.110*u+.021*Math.sin(PI*v);return [x,y,z]},32,56,[-.025,.007,0],-.004);
// V5: source near-side and favorite underside show a curved triangular wedge
// between the cheek frame and pendant, continuous beneath the crown. Form
// the inner web as a broad cast surface with a raked lower ridge, behind
// the thin outer flange so the different visible planes remain identifiable.
const chinTop=[
 [.287,1.081,.118],[.391,1.132,.137],[.516,1.116,.144],
 [.632,1.072,.103],[.713,1.009,.066]
];
const chinBottom=[
 [.292,.925,.083],[.412,.842,.129],[.507,.822,.164],
 [.600,.893,.124],[.678,.944,.059]
];
function chinWeb(s,t){
 let a=spline(chinTop,s),b=spline(chinBottom,s),p=mix(a,b,t);
 p[2]+=.041*Math.sin(PI*t)*Math.sin(PI*s);
 p[0]+=.018*Math.sin(PI*t)*Math.sin(PI*s);
 return p;
}
thickPatch(chinWeb,56,58,[.012,.006,-.086],-.009);
// Folded inner downward triangular face: bridges the chin to the short
// transverse rail and joins the pendant root behind the visible near flange.
poly([[.348,1.087,.018],[.582,1.092,.013],[.698,1.000,.032],[.646,.922,.034],
 [.527,.819,.076],[.412,.842,.058],[.405,1.011,-.118],[.555,.998,-.116],
 [.614,.935,-.080],[.513,.852,-.063]],[[0,1,2,3,4,5],[0,5,9,6],[0,6,7,1],[1,7,8,2],[2,8,3],[3,8,9,4],[4,9,5],[6,9,8,7]],-.014);
// Two folded plates rising toward the crown. The near plate is strongly
// triangular in side profile with a knife-like lower tip.
// In the close side photo this is a separate triangular flange to
// the right of the cheek frame; the slanted ridge is one deliberate facet.
poly([[.465,1.067,.163],[.630,.952,.112],[.521,.810,.190],[.485,.831,.241],
 [.535,.945,.203],[.445,1.049,.114],[.604,.950,.068],[.510,.813,.144]],
 [[0,1,4],[1,2,4],[2,3,4],[3,0,4],[0,3,2,7,5],[0,5,6,1],[1,6,7,2],[5,7,6]],-.008);
poly([[.256,.825,-.120],[.417,.785,-.195],[.507,.935,-.178],[.339,1.064,-.125],[.437,.927,-.058],[.422,.802,-.052]],[[0,1,2,3],[1,5,4,2],[2,4,3],[0,3,4,5],[0,5,1]],-.019);
const nearOuter=[[-.229,-.104],[-.220,.065],[-.154,.148],[-.056,.177],[.091,.158],[.185,.112],[.195,.011],[.206,-.205],[.100,-.180],[-.052,-.159],[-.170,-.147]];
const nearInner=[[-.159,-.047],[-.165,.054],[-.122,.105],[-.048,.113],[.053,.101],[.112,.060],[.121,-.004],[.098,-.102],[.041,-.117],[-.055,-.109],[-.119,-.085]];
const farOuter=[[-.245,-.138],[-.266,.024],[-.181,.187],[-.012,.235],[.160,.213],[.261,.102],[.265,-.074],[.168,-.207],[-.061,-.216]];
const farInner=[[-.151,-.080],[-.169,.012],[-.112,.121],[-.005,.155],[.095,.135],[.173,.060],[.164,-.035],[.109,-.125],[-.041,-.143]];
function castArm(rows,tone=.012){
 const fn=(s,t)=>{let [x,y,z,w,d]=spline(rows,s),A=spline(rows,clamp(s+.001,0,1)).slice(0,3),B=spline(rows,clamp(s-.001,0,1)).slice(0,3),n=norm(sub(A,B)),u=norm(cross(n,[0,0,1])),v=norm(cross(n,u)),a=t*TAU;
 return add([x,y,z],add(mul(u,w*superc(Math.cos(a),.16)),mul(v,d*superc(Math.sin(a),.20))))};
 surface(fn,50,52,tone,true);for(let q of [0,1])for(let j=0;j<52;j++)tri(spline(rows,q).slice(0,3),fn(q,j/52),fn(q,(j+1)/52),null,null,null,tone);
}
// Near cheek, asymmetric cast rim and inset circular eccentric shaft.
const nearA=norm([.10,.028,1]),nearC=[.314,.948,.222],[nu,nv,nn]=localBasis(nearA);
castFrame(nearC,nearA,nearOuter,nearInner,.139,.014,true);
castDisc(add(add(nearC,mul(nu,-.035)),mul(nn,-.060)),nearA,.127,.069,-.040,.130);
castDisc(add(nearC,add(add(mul(nn,.039),mul(nv,.017)),mul(nu,-.047))),nearA,.079,.120,.003,.076);
castArm([[.021,.227,.31,.065,.054],[.058,.355,.319,.069,.053],[.184,.763,.331,.066,.054],[.252,.982,.350,.072,.061],[.273,.994,.350,.036,.041]],.016);
// Reverse cheek, larger oval casting and distinctly projecting folded
// pyramid driver seen as a right-hand silhouette in photo 7.
const farA=norm([.29,.018,-1]),farC=[.300,.974,-.241],[fu,fv,fn]=localBasis(farA);
castFrame(farC,farA,farOuter,farInner,.20,.015);
castDisc(add(farC,mul(fn,-.063)),farA,.165,.072,-.045,.158);
castDisc(add(farC,mul(fn,.018)),farA,.103,.12,-.008,.113);
castArm([[-.277,.47,-.367,.083,.053],[-.159,.61,-.381,.078,.058],[.126,.855,-.387,.061,.059],[.273,1.021,-.381,.064,.060],[.291,1.03,-.382,.035,.041]],.010);
// local-coordinate pyramid block: crown apex, upper triangular bevel,
// pronounced central vertical fold and two inequivalent side planes.
const driverA=norm([.37,-.045,-.93]),driverC=[.35,.927,-.343],[du,dv,dn]=localBasis(driverA);
const driverVerts=[
 [-.117,.058,.025],[.004,.161,.012],[.132,.052,.025],[.111,-.146,.032],[-.102,-.163,.036],
 [-.079,.016,.141],[.083,.025,.146],[.090,-.123,.141],[-.070,-.150,.141],[.005,.090,.166],
 [.005,.022,.172],[.007,-.137,.167]
].map(([a,b,c])=>layerPoint(driverC,du,dv,dn,[a,b],c));
poly(driverVerts,[[0,1,9,5],[1,2,6,9],[2,3,7,6],[3,4,8,7],[4,0,5,8],
 [5,9,10],[9,6,10],[5,10,11,8],[10,6,7,11],[0,4,3,2,1],[8,11,7,3,4]],.010);
// Deeply sculpted taper/hook. Unlike a tiny detached ball, the pendant's
// asymmetric tapered body descends across the front-left of the head and
// its hooked end curls into a rounded tip within its own mass.
const pendRows=[
 [.604,1.114,.035,.142,.115,-.01],
 [.632,1.073,.030,.129,.112,-.020],
 [.660,1.028,.023,.104,.103,-.035],
 [.691,.980,.010,.081,.086,-.039],
 [.715,.929,.004,.058,.071,-.032],
 [.718,.883,.004,.044,.052,-.015],
 [.696,.846,.010,.040,.042,0],
 [.667,.839,.018,.032,.036,.010],
 [.649,.850,.020,.019,.023,.006]
];
function pendant(s,t){
 let [x,y,z,d,w,bias]=spline(pendRows,s),a=TAU*t,c=Math.cos(a),si=Math.sin(a);
 // asymmetric longitudinal crease: one large convex face, one narrower
 // folded face. Shape gradually changes from a wide cowl-attached wedge
 // to a narrow curl; no inflated spherical middle.
 let qx=d*superc(c,.69),qz=w*superc(si,.67);
 qx+=bias*Math.sin(a);qx+=.020*Math.sin(PI*s)*Math.cos(2*a+.35);
 qz+=.012*Math.sin(PI*s)*Math.sin(2*a)+.016*Math.sin(PI*s)*Math.pow(Math.max(0,si),12);
 return [x+qx+.047*Math.sin(PI*s/2),y+.009*Math.sin(a)*Math.sin(PI*s),z+qz+.025*Math.sin(PI*s)];
}
surface(pendant,66,92,.010,true);
for(let t of [0,1])for(let j=0;j<92;j++)tri(spline(pendRows,t).slice(0,3),pendant(t,j/92),pendant(t,(j+1)/92),null,null,null,-.009);
// Small rounded terminal curl, almost tangent to the end of the hook.
ellipsoid([.700,.846,.020],[.053,.047,.047],.008);
rod([-.163,.374,-.035],[.217,.869,-.07],.044,.033,.035,.034,-.028,.17);
// Exact published envelope, not a metric scan: independent axes normalized to collection size.
const lo=[Infinity,Infinity,Infinity],hi=lo.map(x=>-x);for(const p of meshPts)for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],p[i]);hi[i]=Math.max(hi[i],p[i])}
const extent=[1.53035,1.4986,.95885],scale=extent.map((e,i)=>e/(hi[i]-lo[i])),center=lo.map((v,i)=>(hi[i]+v)/2);
const verts=[],lines=[];for(const f of faces){const p=f.slice(0,3).map(v=>v.map((n,i)=>(n-center[i])*scale[i])),ns=f.slice(3,6).map(v=>norm(v.map((n,i)=>n/scale[i])));for(let i=0;i<3;i++)verts.push(...p[i],...ns[i],f[6]);for(const [a,b] of [[0,1],[1,2],[2,0]])lines.push(...p[a],...p[b]);}
info.textContent=faces.length.toLocaleString()+' triangles · 153.0 × 149.9 × 95.9 cm (catalogue envelope) · interpreted geometry';
if(!gl){err.hidden=false;err.textContent='WebGL unavailable. Use the original cast photographs below.'}else{
 const vert='precision mediump float;attribute vec3 p,n;attribute float tone;uniform vec3 right,up,forward;uniform vec2 aspect,shift;uniform float zoom;varying vec3 N,P;varying float T;void main(){P=p;N=n;T=tone;vec3 v=vec3(dot(p,right),dot(p,up),dot(p,forward));gl_Position=vec4(v.xy*aspect*zoom+shift,-v.z*.28,1.);}';
 const frag='precision mediump float;uniform vec3 right,up,forward;uniform float clay,wire,lineLight;varying vec3 N,P;varying float T;void main(){if(wire>.5){gl_FragColor=mix(vec4(.23,.24,.24,.11),vec4(.88,.90,.88,.44),lineLight);return;}vec3 n=normalize(N);if(!gl_FrontFacing)n=-n;vec3 eye=forward;vec3 r=reflect(-eye,n);float key=max(0.,dot(n,normalize(vec3(-.5,.85,.55))));float fill=max(0.,dot(n,normalize(vec3(.65,.4,-.75))));float soft=pow(max(0.,dot(r,normalize(vec3(-.65,.9,.42)))),9.);float strip=pow(max(0.,dot(r,normalize(vec3(.7,.7,-.45)))),19.);float sky=smoothstep(-.28,.65,r.y);float rim=pow(1.-abs(dot(n,eye)),3.);float pat=sin(P.x*107.1+sin(P.y*187.3)*2.)*sin(P.z*183.1+P.x*53.8)*.007+sin(P.x*29.3+P.z*19.3)*sin(P.y*31.1+P.x*6.)*.010;vec3 base=vec3(.118,.112,.091)+T;float room=pow(max(0.,dot(r,normalize(vec3(-.1,.76,-.64)))),6.);vec3 metal=base*(.53+key*.62+fill*.29)+vec3(.13,.116,.092)*sky+vec3(.87,.85,.79)*soft+vec3(.48,.45,.40)*strip+vec3(.17,.15,.12)*room+rim*.048+pat;if(T<-.052)metal*=.57;vec3 matte=vec3(.54,.54,.53)*(.38+.68*key+.22*fill)+T+pat;gl_FragColor=vec4(mix(metal,matte,clay),1.);}';
 window.addEventListener('error',e=>{err.hidden=false;err.textContent='3D renderer: '+e.message});
 function sh(type,src){let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
 let prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,vert));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,frag));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);
 let pa=gl.getAttribLocation(prog,'p'),na=gl.getAttribLocation(prog,'n'),ta=gl.getAttribLocation(prog,'tone'),un={};for(let x of ['right','up','forward','aspect','shift','zoom','clay','wire','lineLight'])un[x]=gl.getUniformLocation(prog,x);
 function buf(data){let b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);return b}
 let b=buf(verts),l=buf(lines),floor=[];for(let i=-6;i<=6;i++){let q=i*.25;floor.push(-1.5,-.762,q,1.5,-.762,q,q,-.762,-1.5,q,-.762,1.5)}let g=buf(floor);
 let yaw=-.59,pitch=.10,zoom=.97,pan=[0,0],wire=false,solid=true,clay=false,spin=false,grid=false,dirty=true,last=0;
 const $=id=>document.getElementById(id), mark=()=>dirty=true;
 function attrs(data,line=false){gl.bindBuffer(gl.ARRAY_BUFFER,data);gl.enableVertexAttribArray(pa);gl.vertexAttribPointer(pa,3,gl.FLOAT,false,line?12:28,0);if(line){gl.disableVertexAttribArray(na);gl.vertexAttrib3f(na,0,1,0);gl.disableVertexAttribArray(ta);gl.vertexAttrib1f(ta,0)}else{gl.enableVertexAttribArray(na);gl.vertexAttribPointer(na,3,gl.FLOAT,false,28,12);gl.enableVertexAttribArray(ta);gl.vertexAttribPointer(ta,1,gl.FLOAT,false,28,24)}}
 function draw(){let f=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)],r=[Math.cos(yaw),0,-Math.sin(yaw)],u=norm(cross(f,r)),ar=canvas.width/canvas.height;gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(.955,.947,.925,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.uniform3fv(un.right,r);gl.uniform3fv(un.up,u);gl.uniform3fv(un.forward,f);gl.uniform2f(un.aspect,Math.min(1,1/ar),Math.min(1,ar));gl.uniform2fv(un.shift,pan);gl.uniform1f(un.zoom,zoom);gl.uniform1f(un.clay,clay?1:0);gl.uniform1f(un.wire,0);if(solid){attrs(b);if(wire)gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1,1);gl.drawArrays(gl.TRIANGLES,0,verts.length/7);gl.disable(gl.POLYGON_OFFSET_FILL);}if(wire){gl.uniform1f(un.wire,1);gl.uniform1f(un.lineLight,solid?1:0);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);attrs(l,true);gl.drawArrays(gl.LINES,0,lines.length/3);gl.disable(gl.BLEND)}if(grid){gl.uniform1f(un.wire,1);gl.uniform1f(un.lineLight,0);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);attrs(g,true);gl.drawArrays(gl.LINES,0,floor.length/3);gl.disable(gl.BLEND)}dirty=false}
 function fit(){let rect=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);if(rect.width){canvas.width=Math.round(rect.width*d);canvas.height=Math.round(rect.height*d);mark()}}
 function pressed(id,v){$(id).setAttribute('aria-pressed',String(v))}
 function stop(){spin=false;pressed('horse-spin',false)}
 function view(a,b){yaw=a; pitch=b;pan=[0,0];zoom=.97;stop();mark()}
 $('horse-reset').onclick=()=>{view(-.59,.10);wire=clay=grid=false;solid=true;pressed('horse-surface',true);for(let k of ['wire','clay','grid'])pressed('horse-'+k,false)};
 $('horse-front').onclick=()=>view(-.59,.10);$('horse-back').onclick=()=>view(PI+.30,.12);$('horse-side').onclick=()=>view(.10,.07);$('horse-top').onclick=()=>view(.91,1.38);
 $('horse-favorite').onclick=()=>{view(2.05,-.12);zoom=2.45;pan=[.02,-.80];mark()};$('horse-scoop').onclick=()=>view(1.01,.18);$('horse-face').onclick=()=>{view(.43,.035);zoom=1.85;pan=[-.15,-.48];mark()};
 $('horse-spin').onclick=()=>{spin=!spin;pressed('horse-spin',spin);mark()};$('horse-wire').onclick=()=>{wire=!wire;pressed('horse-wire',wire);mark()};$('horse-surface').onclick=()=>{solid=!solid;pressed('horse-surface',solid);mark()};$('horse-clay').onclick=()=>{clay=!clay;pressed('horse-clay',clay);mark()};$('horse-grid').onclick=()=>{grid=!grid;pressed('horse-grid',grid);mark()};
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
