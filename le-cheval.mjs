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
const baseOutline=[[-.65,-.345],[.205,-.398],[.345,-.238],[.315,.247],[.135,.435],[-.365,.435],[-.66,.272]];
let bottom=baseOutline.map(([x,z])=>[x,0,z]),top=baseOutline.map(([x,z],i)=>[x,.14+.060*Math.max(0,-x)+.064*Math.max(0,z),z]);
prism(bottom,top,-.012);
// A broad asymmetric triangular plinth web, not a pair of detached sticks.
poly([[-.60,.145,-.32],[.105,.14,-.34],[.135,.16,.29],[-.40,.17,.35],[-.145,.844,-.262],[-.185,.755,.042],[-.16,.425,.22],[-.40,.49,-.065]],[[0,1,4],[0,4,7,3],[1,2,6,5,4],[2,3,7,6],[4,5,6,7],[0,3,2,1]],-.005);
// Recessed saddle on the pedestal underneath the forward connecting arm.
capLoft([[-.29,.18,.15,.03,.23],[-.18,.23,.14,.060,.245],[-.04,.26,.093,.10,.27],[.08,.19,.06,.055,.27]],.005,.57);
// Rear bell/cowling: oval mouth faces diagonally left and toward near side;
// the outer opening is genuinely unfilled, with a lipped interior wall.
const hoodRows=[
 [-.523,.857,.126,.337,.277,-.66,-.35,.665],
 [-.399,.962,.052,.337,.255,-.59,-.41,.69],
 [-.208,1.095,-.055,.318,.225,-.48,-.44,.76],
 [-.072,1.220,.003,.199,.126,-.38,-.45,.81],
 [.010,1.265,.092,.091,.047,-.06,-.44,.90],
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
// Closed terminal cowl shoulder, tucked under the triangular crown; only
// the real rear-mouth recess remains open. Prevent the small front ring
// from reading as a second open eye through the crown's concavity.
const terminalC=[.010,1.265,.092];
surface((r,t)=>mix(terminalC,hood(1,t),r),18,104,-.012);
surface((r,t)=>mix(add(terminalC,[-.018,-.009,.006]),hood(1,1-t,true),r),18,104,-.019);
// V5: the near-side cowling is not simply a cutaway cylinder. In
// the project's matched side reference its lower side is one broad, tapered bronze
// web flowing down towards the diagonal blade and up behind the cheek. Use
// the exact lower edge of the hood as the upper boundary of the joining mass.
const bellyRows=[
 [-.502,.626,.242],[-.403,.553,.278],[-.248,.480,.287],
 [-.127,.567,.281],[-.022,.704,.253],[.144,.870,.200],[.265,.955,.141]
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
 [-.300,.514,.127,.046,.065],
 [-.269,.585,.115,.075,.091],
 [-.200,.681,.084,.109,.127],
 [-.067,.806,.037,.188,.179],
 [.040,.937,.009,.194,.191],
 [.159,1.062,-.015,.150,.145],
 [.232,1.158,-.025,.101,.104]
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
// V7 continuous reverse cowl. The studio reference shows one uninterrupted
// sloping broad bronze shield, not a separate banana-shaped sheet laid over
// the rear housing. Each row contains upper and lower projected contour
// landmarks and a cross-sectional bulge (depth estimated from other views).
// The upper edge joins the existing near-side bell; the terminal cut plane
// shares the actual outer perimeter of the last section.
const reverseRows=[
 [.045,1.341,.034, .065,1.119,-.225,.075],
 [-.072,1.360,.038,-.045,1.034,-.325,.135],
 [-.239,1.287,.031,-.150,.892,-.356,.160],
 [-.403,1.176,.049,-.258,.769,-.386,.165],
 [-.585,1.042,.066,-.345,.665,-.394,.155],
 [-.731,.940,-.049,-.354,.553,-.350,.082]
];
function reverseCowlRaw(s,t){
 let [tx,ty,tz,bx,by,bz,h]=spline(reverseRows,s);
 let a=PI*t,p=mix([tx,ty,tz],[bx,by,bz],t);
 p[0]-=.059*Math.sin(a)*(.45+.55*s);p[1]+=.045*Math.sin(a);
 p[2]-=h*Math.sin(a)+.075*Math.sin(a)*(1-.6*s);
 return p;
}
function reverseCowl(s,t){
 if(s<=.81)return reverseCowlRaw(s,t);
 // Contiguous oblique terminal cut: a broad raked plane connects the
 // tapered main shell to the trailing face. Share boundary vertices,
 // rather than placing an independent cap across it.
 let k=(s-.81)/.19,a=reverseCowlRaw(.81,t),b=reverseCowlRaw(1,t);
 b[2]-=.075*Math.sin(PI*t);
 return mix(a,b,k);
}
thickPatch((s,t)=>reverseCowl(.81*s,t),60,70,[.018,-.008,.025],.008);
thickPatch((s,t)=>reverseCowl(.81+.19*s,t),15,70,[.018,-.008,.025],.018);
// Terminal edge joins its opposite side inward; no detached plate.
const rearCutCenter=[-.603,.742,-.104];
for(let j=0;j<70;j++)tri(rearCutCenter,reverseCowl(1,j/70),reverseCowl(1,(j+1)/70),null,null,null,.008);
// Broad cast blade: shaped sections give a folded bright rim and a wide
// uninterrupted oblique face that crosses the flywheel and widens at base.
const bladeRows=[[-.698,.785,.223,.091,.053],[-.555,.617,.280,.093,.065],[-.295,.392,.320,.116,.075],[-.046,.177,.326,.154,.066]];
function blade(s,t){let [x,y,z,w,d]=spline(bladeRows,s),n=norm([.73,-.68,.14]),u=norm(cross(n,[0,0,1])),v=norm(cross(n,u)),q=TAU*t;
 return add([x,y,z],add(mul(u,w*superc(Math.cos(q),.17)),mul(v,d*superc(Math.sin(q),.15))));
}
surface(blade,52,54,.010,true);
for(let q of [0,1])for(let j=0;j<54;j++)tri(spline(bladeRows,q).slice(0,3),blade(q,j/54),blade(q,(j+1)/54),null,null,null,-.003);
// In the same oblique plane as the rear cowling mouth, a recessed thick
// flywheel with a flat cast rim and three unequal, curved/block-like spokes.
const rear=[-.535,.842,.126],ax=[-.66,-.35,.665],[ru,rv,rn]=localBasis(ax),rc=add(rear,mul(rn,-.065));
const circle=(r,ry=r)=>Array.from({length:16},(_,i)=>[r*Math.cos(i*TAU/16),ry*Math.sin(i*TAU/16)]);
castFrame(rc,ax,circle(.283,.270),circle(.213,.203),.183,.006,true);
castDisc(add(rc,mul(rn,-.095)),ax,.215,.065,-.063,.202);
let hub=add(add(rc,mul(rv,-.069)),mul(ru,-.051));
function gearBar(a,b,w0,w1,d0,d1,tone){rod(layerPoint(rc,ru,rv,rn,a,.006),layerPoint(rc,ru,rv,rn,b,.034),w0,w1,d0,d1,tone,.12)}
gearBar([-.169,.107],[.112,.063],.062,.052,.051,.055,-.002);
gearBar([-.047,-.072],[.161,-.100],.048,.040,.05,.042,-.018);
gearBar([-.143,-.038],[-.184,.143],.047,.057,.044,.049,-.008);
castDisc(add(hub,mul(rn,.055)),ax,.079,.10,.012);
// Lower rear heel beneath the wheel: a thick curved continuation of the
// rear bell and blade. The wall begins on the *lower* outer annulus only,
// so the original open wheel recess and spokes remain visually accessible.
function rearHeel(s,t){
 let a=-2.70+2.05*s,ringPoint=layerPoint(rc,ru,rv,rn,[.279*Math.cos(a),.266*Math.sin(a)],-.052);
 let b=spline(bladeRows,.08+.57*s).slice(0,3),p=mix(ringPoint,b,t);
 p[0]-=.046*Math.sin(PI*t)*(1-s);
 p[2]-=.054*Math.sin(PI*t)+.07*t;
 return p;
}
thickPatch(rearHeel,44,46,[.040,-.025,-.035],-.008);
// V6 studio silhouette landmarks: reverse side viewed as a high arched
// triangular saddle, with a long tapered nose and *flat broad basal lip*.
// These are x/y contour landmarks with estimated z depth from other views.
const crownOutline=[
 [.761,1.173,-.048],[.766,1.151,-.044],[.748,1.121,-.042],
 [.681,1.106,-.081],[.553,1.092,-.141],[.401,1.084,-.195],
 [.255,1.088,-.228],[.125,1.103,-.229],[.023,1.153,-.207],
 [-.028,1.204,-.173],[-.042,1.303,-.123],[-.012,1.379,-.071],
 [.070,1.445,-.028],[.184,1.490,.008],[.273,1.480,.014],
 [.394,1.425,-.012],[.537,1.340,-.039],[.665,1.254,-.051]
];
const crownCenter=[.341,1.255,-.072];
function crownAt(r,t,inside=false){
 let edge=closedSpline(crownOutline,t),q=sub(edge,crownCenter),s=inside?.965*r:r;
 // Opening is a broad contoured plane on reverse, shallow dish, not a deep pot.
 // The far surface bulges outward convexly; both use a common traced outline.
 const x=crownCenter[0]+q[0]*s,y=crownCenter[1]+q[1]*s,
 valley=.075+.030*(x-.32)+.024*(y-1.25);
 let z=inside?(valley+(edge[2]-valley)*r*r):
 (.243+(edge[2]-.243)*Math.pow(r,2.32));
 // Solid bronze lip is thicker at its long low edge; the two skins remain separated.
 if(inside)z+=.012*Math.pow(r,7);
 else z+=.034*Math.pow(r,4);
 return [x,y,z];
}
surface((r,t)=>crownAt(.025+.975*r,t,false),68,144,.015,true);
surface((r,t)=>crownAt(.025+.975*r,1-t,true),68,144,-.026,true);
const crownBack=[crownCenter[0],crownCenter[1],.243],crownFloor=[crownCenter[0],crownCenter[1],.075];
for(let j=0;j<144;j++){
 let a=j/144,b=(j+1)/144;
 tri(crownBack,crownAt(.025,a,false),crownAt(.025,b,false),[0,0,1],[0,0,1],[0,0,1],.013);
 tri(crownFloor,crownAt(.025,b,true),crownAt(.025,a,true),[0,0,-1],[0,0,-1],[0,0,-1],-.026);
}
// The facet band across the bottom is intentionally planar/flat with a
// raised creased edge; no unnaturally round ring or concentric bowl lip.
surface((s,t)=>{let p=mix(crownAt(1,t,false),crownAt(1,t,true),s);
 return add(p,[0, -.009*Math.pow(Math.max(0,1-(p[1]-1.095)/.055),2)*Math.sin(PI*s),.006*Math.sin(PI*s)]);
},12,144,.016,true);
// Rectangular lower crown fascia traced from the monochrome crop. It is a
// thick nearly horizontal cast lip, not a uniformly round rolled rim.
thickPatch((s,t)=>{
 let a=crownAt(1,.016+.426*s,true),p=add(a,[.006*t,-.050*t,.017*t]);
 return p;
},64,10,[.007,0,.030],.013);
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
poly([[.256,.790,-.102],[.442,.776,-.165],[.506,.935,-.150],[.339,1.064,-.115],[.437,.927,-.058],[.422,.802,-.052]],[[0,1,2,3],[1,5,4,2],[2,4,3],[0,3,4,5],[0,5,1]],-.019);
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
const nearA=norm([.10,.028,1]),nearC=[.342,.996,.207],[nu,nv,nn]=localBasis(nearA);
castFrame(nearC,nearA,nearOuter.map(p=>p.map(v=>v*.87)),nearInner.map(p=>p.map(v=>v*.87)),.127,.014,true);
castDisc(add(add(nearC,mul(nu,-.035)),mul(nn,-.060)),nearA,.115,.062,-.040,.118);
castDisc(add(nearC,add(add(mul(nn,.039),mul(nv,.017)),mul(nu,-.047))),nearA,.071,.108,.003,.069);
castArm([[-.063,.205,.292,.057,.048],[-.011,.343,.304,.061,.049],[.164,.758,.319,.061,.050],[.278,1.026,.327,.066,.055],[.302,1.041,.327,.033,.037]],.016);
// Reverse cheek, larger oval casting and distinctly projecting folded
// pyramid driver seen as a right-hand silhouette in photo 7.
const farA=norm([.29,.018,-1]),farC=[.328,1.015,-.222],[fu,fv,fn]=localBasis(farA);
castFrame(farC,farA,farOuter.map(p=>p.map(v=>v*.86)),farInner.map(p=>p.map(v=>v*.86)),.147,.010,true);
castDisc(add(farC,mul(fn,-.063)),farA,.133,.044,-.059,.130);
castDisc(add(farC,mul(fn,.018)),farA,.092,.096,-.013,.099);
castArm([[-.488,.174,-.337,.101,.058],[-.339,.431,-.354,.085,.052],[-.186,.625,-.362,.071,.050],[-.020,.792,-.362,.062,.052],[.158,.932,-.355,.053,.054],[.293,1.064,-.348,.058,.054],[.314,1.075,-.348,.030,.037]],.010);
// local-coordinate pyramid block: crown apex, upper triangular bevel,
// pronounced central vertical fold and two inequivalent side planes.
const driverA=norm([.90,-.045,-.435]),driverC=[.402,.967,-.136],[du,dv,dn]=localBasis(driverA);
const driverVerts=[
 [-.117,.058,.025],[.004,.161,.012],[.132,.052,.025],[.111,-.146,.032],[-.102,-.163,.036],
 [-.079,.016,.141],[.083,.025,.146],[.090,-.123,.141],[-.070,-.150,.141],[.005,.090,.166],
 [.005,.022,.172],[.007,-.137,.167]
].map(([a,b,c])=>layerPoint(driverC,du,dv,dn,[a*.9,b*.9],c*.74));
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
 [.649,.850,.020,.031,.031,.006],[.653,.857,.023,.018,.022,.002],[.658,.863,.023,.004,.006,0]
];
function pendant(s,t){
 let [x,y,z,d,w,bias]=spline(pendRows,s),a=TAU*t,c=Math.cos(a),si=Math.sin(a);x+=.014;y+=.033*(1-s)-.019*s;d*=.91;w*=.87;
 // asymmetric longitudinal crease: one large convex face, one narrower
 // folded face. Shape gradually changes from a wide cowl-attached wedge
 // to a narrow curl; no inflated spherical middle.
 let qx=d*superc(c,.69),qz=w*superc(si,.67);
 qx+=bias*Math.sin(a);qx+=.020*Math.sin(PI*s)*Math.cos(2*a+.35);
 qz+=.012*Math.sin(PI*s)*Math.sin(2*a)+.016*Math.sin(PI*s)*Math.pow(Math.max(0,si),12);
 return [x+qx+.047*Math.sin(PI*s/2),y+.009*Math.sin(a)*Math.sin(PI*s),z+qz+.025*Math.sin(PI*s)];
}
surface(pendant,66,92,.010,true);
for(let t of [0,1]){let c=mul(Array.from({length:92},(_,j)=>pendant(t,j/92)).reduce(add,[0,0,0]),1/92);for(let j=0;j<92;j++)tri(c,pendant(t,j/92),pendant(t,(j+1)/92),null,null,null,-.009);}
// Small rounded terminal curl, almost tangent to the end of the hook.
// Round terminus overlaps the terminal loft cross-section, not a loose sphere.
ellipsoid([.713,.839,.034],[.033,.033,.033],.008);
rod([-.163,.374,-.035],[.217,.869,-.07],.044,.033,.035,.034,-.028,.17);
// Exact published envelope, not a metric scan: independent axes normalized to collection size.
const lo=[Infinity,Infinity,Infinity],hi=lo.map(x=>-x);for(const p of meshPts)for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],p[i]);hi[i]=Math.max(hi[i],p[i])}
const extent=[1.53035,1.4986,.95885],scale=extent.map((e,i)=>e/(hi[i]-lo[i])),center=lo.map((v,i)=>(hi[i]+v)/2);
// Pack the V7 surface and its three edges per face directly into GPU layout.
// Avoid holding two growable Number arrays plus float copies on mobile.
meshPts.length = 0;
const triangleCount = faces.length;
const verts = new Float32Array(triangleCount * 3 * 7);
const lines = new Float32Array(triangleCount * 6 * 3);
for (let i = 0; i < triangleCount; i++) {
  const face = faces[i];
  const start = i * 21;
  for (let j = 0; j < 3; j++) {
    const offset = start + j * 7;
    const normal = norm(face[j + 3].map((n, k) => n / scale[k]));
    for (let k = 0; k < 3; k++) {
      verts[offset + k] = (face[j][k] - center[k]) * scale[k];
      verts[offset + 3 + k] = normal[k];
    }
    verts[offset + 6] = face[6];
  }
  for (let j = 0; j < 3; j++) {
    const edge = i * 18 + j * 6;
    const next = (j + 1) % 3;
    for (let k = 0; k < 3; k++) {
      lines[edge + k] = verts[start + j * 7 + k];
      lines[edge + 3 + k] = verts[start + next * 7 + k];
    }
  }
}
faces.length = 0;
info.textContent = 'V7 · ' + triangleCount.toLocaleString('en-US') + ' triangles · 153 × 149.9 × 95.9 cm (W × H × D)';
const statusLine = document.getElementById('horse-status');
if (!gl) {
  statusLine.hidden = true;
  err.hidden = false;
  canvas.tabIndex = -1;
  for (const control of document.querySelectorAll('#horse-lab button')) control.disabled = true;
  err.textContent = 'WebGL is unavailable. Open Study notes for the reconstruction and links to the original works.';
} else {
 const vert='precision mediump float;attribute vec3 p,n;attribute float tone;uniform vec3 right,up,forward;uniform vec2 aspect,shift;uniform float zoom;varying vec3 N,P;varying float T;void main(){P=p;N=n;T=tone;vec3 v=vec3(dot(p,right),dot(p,up),dot(p,forward));gl_Position=vec4(v.xy*aspect*zoom+shift,-v.z*.28,1.);}';
 const frag='precision mediump float;uniform vec3 right,up,forward;uniform float clay,wire,lineLight;varying vec3 N,P;varying float T;void main(){if(wire>.5){gl_FragColor=mix(vec4(.23,.24,.24,.11),vec4(.88,.90,.88,.44),lineLight);return;}vec3 n=normalize(N);if(!gl_FrontFacing)n=-n;vec3 eye=forward;vec3 r=reflect(-eye,n);float key=max(0.,dot(n,normalize(vec3(-.5,.85,.55))));float fill=max(0.,dot(n,normalize(vec3(.65,.4,-.75))));float soft=pow(max(0.,dot(r,normalize(vec3(-.65,.9,.42)))),9.);float strip=pow(max(0.,dot(r,normalize(vec3(.7,.7,-.45)))),19.);float sky=smoothstep(-.28,.65,r.y);float rim=pow(1.-abs(dot(n,eye)),3.);float pat=sin(P.x*107.1+sin(P.y*187.3)*2.)*sin(P.z*183.1+P.x*53.8)*.007+sin(P.x*29.3+P.z*19.3)*sin(P.y*31.1+P.x*6.)*.010;vec3 base=vec3(.118,.112,.091)+T;float room=pow(max(0.,dot(r,normalize(vec3(-.1,.76,-.64)))),6.);float gallery=pow(max(0.,dot(r,normalize(vec3(.22,.24,-.95)))),6.);vec3 metal=base*(.57+key*.58+fill*.35)+vec3(.13,.116,.092)*sky+vec3(.87,.85,.79)*soft+vec3(.48,.45,.40)*strip+vec3(.17,.15,.12)*room+vec3(.19,.20,.19)*gallery+rim*.045+pat;if(T<-.052)metal*=.57;vec3 matte=vec3(.54,.54,.53)*(.38+.68*key+.22*fill)+T+pat;gl_FragColor=vec4(mix(metal,matte,clay),1.);}';
 window.addEventListener('error',e=>{err.hidden=false;err.textContent='3D renderer: '+e.message});
 function sh(type,src){let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
 let prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,vert));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,frag));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);
 let pa=gl.getAttribLocation(prog,'p'),na=gl.getAttribLocation(prog,'n'),ta=gl.getAttribLocation(prog,'tone'),un={};for(let x of ['right','up','forward','aspect','shift','zoom','clay','wire','lineLight'])un[x]=gl.getUniformLocation(prog,x);
 function buf(data){let b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);return b}
 let b=buf(verts),l=buf(lines),floor=[];for(let i=-6;i<=6;i++){let q=i*.25;floor.push(-1.5,-.762,q,1.5,-.762,q,q,-.762,-1.5,q,-.762,1.5)}let g=buf(new Float32Array(floor));
 let yaw=-.59,pitch=.10,zoom=.97,pan=[0,0],wire=false,solid=true,clay=false,spin=false,grid=false;
 let queued = false, last = 0;
 function mark() {
   if (queued) return;
   queued = true;
   requestAnimationFrame(tick);
 }
 function tick(time) {
   queued = false;
   if (spin) {
     if (last) yaw += Math.min(.05, (time - last) / 1000) * .35;
     last = time;
     mark();
   } else {
     last = 0;
   }
   if (canvas.width && canvas.height) {
     draw();
     const percent = Math.round(100 * zoom / .97) + '%';
     if ($('zoom-level').textContent !== percent) $('zoom-level').textContent = percent;
     statusLine.hidden = solid || wire;
     if (!statusLine.hidden) statusLine.textContent = 'Turn on Surface or Wireframe to see the sculpture.';
   }
 }
 const $=id=>document.getElementById(id);
 function attrs(data,line=false){gl.bindBuffer(gl.ARRAY_BUFFER,data);gl.enableVertexAttribArray(pa);gl.vertexAttribPointer(pa,3,gl.FLOAT,false,line?12:28,0);if(line){gl.disableVertexAttribArray(na);gl.vertexAttrib3f(na,0,1,0);gl.disableVertexAttribArray(ta);gl.vertexAttrib1f(ta,0)}else{gl.enableVertexAttribArray(na);gl.vertexAttribPointer(na,3,gl.FLOAT,false,28,12);gl.enableVertexAttribArray(ta);gl.vertexAttribPointer(ta,1,gl.FLOAT,false,28,24)}}
 function draw(){let f=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)],r=[Math.cos(yaw),0,-Math.sin(yaw)],u=norm(cross(f,r)),ar=canvas.width/canvas.height;gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(.955,.947,.925,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.uniform3fv(un.right,r);gl.uniform3fv(un.up,u);gl.uniform3fv(un.forward,f);gl.uniform2f(un.aspect,Math.min(1,1/ar),Math.min(1,ar));gl.uniform2fv(un.shift,pan);gl.uniform1f(un.zoom,zoom);gl.uniform1f(un.clay,clay?1:0);gl.uniform1f(un.wire,0);if(solid){attrs(b);if(wire)gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1,1);gl.drawArrays(gl.TRIANGLES,0,verts.length/7);gl.disable(gl.POLYGON_OFFSET_FILL);}if(wire){gl.uniform1f(un.wire,1);gl.uniform1f(un.lineLight,solid?1:0);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);attrs(l,true);gl.drawArrays(gl.LINES,0,lines.length/3);gl.disable(gl.BLEND)}if(grid){gl.uniform1f(un.wire,1);gl.uniform1f(un.lineLight,0);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);attrs(g,true);gl.drawArrays(gl.LINES,0,floor.length/3);gl.disable(gl.BLEND)}}
 function fit() {
   const rect = canvas.getBoundingClientRect();
   const d = Math.min(devicePixelRatio || 1, 2);
   const width = Math.round(rect.width * d), height = Math.round(rect.height * d);
   if (width && height && (canvas.width !== width || canvas.height !== height)) {
     canvas.width = width;
     canvas.height = height;
   }
   mark();
 }
 function pressed(id,v){$(id).setAttribute('aria-pressed',String(v))}
 let xrayPrior=null;
 const xrayActive=()=>!solid&&wire&&grid;
 function syncXray(manual=false){if(manual)xrayPrior=null;pressed('horse-xray',xrayActive());mark()}
 $('horse-xray').onclick=()=>{
   if(xrayActive()){[solid,wire,grid]=xrayPrior||[true,false,false];xrayPrior=null}
   else{xrayPrior=[solid,wire,grid];solid=false;wire=true;grid=true}
   pressed('horse-surface',solid);pressed('horse-wire',wire);pressed('horse-grid',grid);syncXray();
 };

 const views = {
   front: [-.59, .10],
   back: [PI - .32, .19],
   side: [.10, .07],
   top: [.91, 1.38],
   scoop: [1.01, .18],
   favorite: [2.05, -.12, 2.45, [.02, -.80]],
   face: [.43, .035, 1.85, [-.15, -.48]],
 };
 let activeView = 'front';
 function selectView(id) {
   if (id === activeView) return;
   if (activeView) pressed('horse-' + activeView, false);
   if (id) pressed('horse-' + id, true);
   activeView = id;
 }
 function stop() {
   spin = false;
   pressed('horse-spin', false);
 }
 function view(id) {
   [yaw, pitch, zoom = .97, pan = [0, 0]] = views[id];
   selectView(id);
   stop();
   mark();
 }
 for (const id of Object.keys(views)) $('horse-' + id).onclick = () => view(id);
 $('horse-reset').onclick = () => {
   view('front');
   wire = clay = grid = false;
   solid = true;
   pressed('horse-surface', true);
   for (const key of ['wire', 'clay', 'grid']) pressed('horse-' + key, false);
   syncXray(true);
 };
 $('horse-spin').onclick = () => {
   spin = !spin;
   selectView(null);
   pressed('horse-spin', spin);
   mark();
 };
 $('horse-wire').onclick = () => { wire = !wire; pressed('horse-wire', wire); syncXray(true) };
 $('horse-surface').onclick = () => { solid = !solid; pressed('horse-surface', solid); syncXray(true) };
 $('horse-clay').onclick = () => { clay = !clay; pressed('horse-clay', clay); mark() };
 $('horse-grid').onclick = () => { grid = !grid; pressed('horse-grid', grid); syncXray(true) };
 $('zoom-in').onclick = () => zoomAt(1.2, 0, 0);
 $('zoom-out').onclick = () => zoomAt(1 / 1.2, 0, 0);

 const pointers = new Map();
 function local(x, y, rect = canvas.getBoundingClientRect()) {
   return [2 * (x - rect.left) / rect.width - 1, 1 - 2 * (y - rect.top) / rect.height];
 }
 function zoomAt(factor, x, y) {
   selectView(null);
   const old = zoom;
   zoom = clamp(zoom * factor, .5, 16);
   const ratio = zoom / old;
   pan = [x + (pan[0] - x) * ratio, y + (pan[1] - y) * ratio];
   mark();
 }
 canvas.addEventListener('wheel', e => {
   if (!e.ctrlKey && !e.metaKey) return;
   e.preventDefault();
   zoomAt(Math.exp(-e.deltaY * .009), ...local(e.clientX, e.clientY));
 }, {passive: false});
 canvas.addEventListener('pointerdown', e => {
   if (pointers.size >= 2) return;
   stop();
   canvas.setPointerCapture(e.pointerId);
   pointers.set(e.pointerId, [e.clientX, e.clientY]);
 });
 canvas.addEventListener('pointermove', e => {
   const old = pointers.get(e.pointerId);
   if (!old) return;
   selectView(null);
   const cur = [e.clientX, e.clientY];
   const rect = canvas.getBoundingClientRect();
   const delta = sub(local(...cur, rect), local(...old, rect));
   if (pointers.size === 2) {
     // Pinch distances are in CSS pixels. Only the midpoint and pan are in clip space.
     const [a, b] = pointers.values();
     const other = a === old ? b : a;
     const before = Math.hypot(...sub(old, other));
     const after = Math.hypot(...sub(cur, other));
     pan = add(pan, mul(delta, .5));
     zoomAt(before > 0 ? after / before : 1, ...local(...mix(cur, other, .5), rect));
   } else if (e.shiftKey || e.buttons === 2) {
     pan = add(pan, delta);
   } else {
     yaw -= delta[0] * 2.6;
     pitch = clamp(pitch - delta[1] * 2, -1.5, 1.5);
   }
   pointers.set(e.pointerId, cur);
   mark();
 });
 for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
   canvas.addEventListener(event, e => pointers.delete(e.pointerId));
 }
 canvas.addEventListener('contextmenu', e => e.preventDefault());
 canvas.addEventListener('keydown', e => {
   if (e.ctrlKey || e.metaKey || e.altKey) return;
   switch (e.key) {
     case 'ArrowLeft': yaw -= .12; break;
     case 'ArrowRight': yaw += .12; break;
     case 'ArrowUp': pitch = clamp(pitch + .12, -1.5, 1.5); break;
     case 'ArrowDown': pitch = clamp(pitch - .12, -1.5, 1.5); break;
     case '+': case '=': zoomAt(1.12, 0, 0); break;
     case '-': zoomAt(1 / 1.12, 0, 0); break;
     default: return;
   }
   e.preventDefault();
   selectView(null);
   stop();
   mark();
 });

 const lab = $('horse-lab'), full = $('horse-full');
 let expanded = false;
 function updateFull() {
   const active = expanded || document.fullscreenElement === lab;
   const label = active ? 'Exit fullscreen' : 'Fullscreen';
   $('full-label').textContent = label;
   full.title = label;
   full.setAttribute('aria-label', label);
   fit();
 }
 function expand(value) {
   expanded = value;
   lab.classList.toggle('expanded', value);
   $('notes-open').disabled = value;
   updateFull();
 }
 full.onclick = async () => {
   if (expanded) return expand(false);
   if (document.fullscreenElement === lab) return document.exitFullscreen();
   try { await lab.requestFullscreen() }
   catch { expand(true) }
 };
 document.addEventListener('fullscreenchange', updateFull);
 document.addEventListener('keydown', e => {
   if (e.key === 'Escape' && expanded) expand(false);
 });
 new ResizeObserver(fit).observe(canvas);
 fit();
}
