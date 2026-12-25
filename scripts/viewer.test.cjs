const vm=require('vm'),fs=require('fs'),assert=require('assert');
const els={}, events={};
let frames = 0;
let bufdata=[],draws=[],attributes=[],uniforms={},raf;
const gl=new Proxy({getShaderParameter:()=>true,getProgramParameter:()=>true,getAttribLocation:(_p,name)=>({p:0,n:1,tone:2})[name],getUniformLocation:(_p,name)=>name,createBuffer:()=>({}),createShader:()=>({}),createProgram:()=>({}),bufferData:(_k,v)=>{assert(v instanceof Float32Array);assert(v.every(Number.isFinite));bufdata.push(v.length)},drawArrays:(...a)=>draws.push(a),vertexAttribPointer:(...a)=>attributes.push(a),TRIANGLES:4,LINES:1,uniform1f:(n,v)=>{assert(Number.isFinite(v));uniforms[n]=v},uniform2f:(n,...v)=>{assert(v.every(Number.isFinite));uniforms[n]=v},uniform2fv:(n,v)=>{assert(v.every(Number.isFinite));uniforms[n]=[...v]},uniform3fv:(n,v)=>{assert(v.every(Number.isFinite));uniforms[n]=[...v]}},{get:(o,k)=>k in o?o[k]:(typeof k==='string'&&k.toUpperCase()===k?1:()=>{})});
const mk=id=>els[id]??={id,hidden:true,textContent:'',getContext:()=>gl,getBoundingClientRect:()=>({width:1100,height:650,left:0,top:0}),setAttribute(k,v){this[k]=v},addEventListener(type, handler){events[type] = handler},setPointerCapture(){},classList:{toggle(){}}};
globalThis.document={getElementById:mk,addEventListener(){}};
globalThis.window={addEventListener(){}};
globalThis.devicePixelRatio=1;globalThis.ResizeObserver=class{observe(){}};
globalThis.requestAnimationFrame=fn=>{frames++;raf=fn};
let src=fs.readFileSync('le-cheval.mjs','utf8')+'\n;globalThis.geometry={triangleCount,verts,lines,extent};';
vm.runInThisContext(src);
assert.equal(geometry.triangleCount, 273060);
assert.deepStrictEqual(geometry.extent, [1.53035, 1.4986, .95885]);
assert.deepStrictEqual(bufdata, [273060 * 21, 273060 * 18, 52 * 3]);
for (let face = 0; face < geometry.triangleCount; face++) {
  for (let i = 0; i < 6; i++) {
    const vertex = [0,1,1,2,2,0][i];
    for (let k = 0; k < 3; k++) {
      assert.strictEqual(geometry.lines[face*18 + i*3 + k], geometry.verts[face*21 + vertex*7 + k]);
    }
  }
}
assert(geometry.verts.every(Number.isFinite));
const dim=[0,1,2].map(k=>[Infinity,-Infinity]);for(let i=0;i<geometry.verts.length;i+=7)for(let k=0;k<3;k++){let x=geometry.verts[i+k];dim[k][0]=Math.min(dim[k][0],x);dim[k][1]=Math.max(dim[k][1],x)}
for(let k=0;k<3;k++)assert(Math.abs(dim[k][1]-dim[k][0]-geometry.extent[k])<1e-6);
raf(20);assert(draws.length>0);mk('horse-favorite').onclick();raf(40);assert.equal(uniforms.zoom,2.45);mk('horse-scoop').onclick();raf(60);assert.equal(uniforms.zoom,.97);mk('horse-face').onclick();raf(65);assert.equal(uniforms.zoom,1.85);assert.deepEqual(uniforms.shift,[-.15,-.48]);mk('horse-clay').onclick();raf(80);assert.equal(uniforms.clay,1);mk('horse-wire').onclick();raf(100);assert.equal(uniforms.wire,1);assert(attributes.some(a=>a[4]===12));assert.equal(uniforms.lineLight,1);
mk('horse-surface').onclick();draws=[];attributes=[];raf(120);assert(draws.length===1&&draws[0][0]===gl.LINES);assert.equal(uniforms.lineLight,0);assert(attributes.every(a=>a[4]===12));mk('horse-wire').onclick();draws=[];raf(140);assert.equal(draws.length,0);mk('horse-reset').onclick();raf(160);assert.equal(uniforms.clay,0);assert.equal(uniforms.wire,0);assert.equal(mk('horse-surface')['aria-pressed'],'true');

mk('horse-xray').onclick();draws=[];raf(180);
assert.equal(mk('horse-xray')['aria-pressed'],'true');
assert.equal(mk('horse-surface')['aria-pressed'],'false');
assert.equal(mk('horse-wire')['aria-pressed'],'true');
assert.equal(mk('horse-grid')['aria-pressed'],'true');
assert.equal(draws.length,2);assert(draws.every(x=>x[0]===gl.LINES));
mk('horse-xray').onclick();draws=[];raf(200);
assert.equal(mk('horse-xray')['aria-pressed'],'false');
assert.equal(mk('horse-surface')['aria-pressed'],'true');
assert(draws.some(x=>x[0]===gl.TRIANGLES));
mk('horse-wire').onclick();raf(220);mk('horse-xray').onclick();raf(240);mk('horse-xray').onclick();raf(260);
assert.equal(mk('horse-wire')['aria-pressed'],'true','restores independent overlay state');
assert.equal(mk('horse-surface')['aria-pressed'],'true');assert.equal(mk('horse-grid')['aria-pressed'],'false');
// Distance must be aspect-independent on this 1100 x 650 canvas.
const point = (type, id, x, y, shiftKey=false) =>
  events[type]({pointerId:id, clientX:x, clientY:y, shiftKey});
const near = (a,b) => assert(Math.abs(a-b) < 1e-8, a + ' differs from ' + b);
mk('horse-reset').onclick();
const beforeDraw = frames;
raf(280);
assert.equal(frames, beforeDraw, 'no animation loop at rest');
const home = uniforms.forward;
point('pointerdown', 1, 500, 325);
point('pointerdown', 2, 600, 325);
point('pointermove', 2, 500, 425);
raf(300);
near(uniforms.zoom, .97);
near(uniforms.shift[0], -100 / 1100);
near(uniforms.shift[1], -100 / 650);
point('pointermove', 2, 500, 525);
raf(320);
near(uniforms.zoom, 1.94);
near(uniforms.shift[0], -100 / 1100);
near(uniforms.shift[1], -200 / 650);
point('pointercancel', 2);
point('pointermove', 1, 540, 325, true);
raf(340);
near(uniforms.shift[0], -20 / 1100);
assert.deepStrictEqual(uniforms.forward, home);
point('pointermove', 1, 600, 350);
point('lostpointercapture', 1);
raf(360);
assert.notDeepStrictEqual(uniforms.forward, home);
mk('horse-reset').onclick();
raf(380);
assert.deepStrictEqual(uniforms.forward, home);
const wheel = {clientX:825, clientY:325, deltaY:-Math.log(2)/.009,
  preventDefault(){this.prevented=true}};
events.wheel(wheel);
assert(!wheel.prevented, 'ordinary scroll belongs to the page');
events.wheel({...wheel, ctrlKey:true});
raf(400);
near(uniforms.zoom, 1.94);
near(uniforms.shift[0], -.5);
mk('horse-spin').onclick();
raf(420);
raf(440);
assert.notDeepStrictEqual(uniforms.forward, home);
events.keydown({key:'ArrowDown', preventDefault(){}});
assert.strictEqual(mk('horse-spin')['aria-pressed'], 'false');
raf(460);
const html=fs.readFileSync('index.html','utf8');
for(const id of ['horse-canvas','horse-lab','horse-meta','horse-error','horse-favorite','horse-face','horse-xray','horse-surface','horse-wire','horse-grid'])assert(html.includes('id="'+id+'"'));
assert(!/data:image|chatgpt\.site|CONVO NODE|ARTIFACTS INDEX/.test(html));
console.log(JSON.stringify({triangles:geometry.triangleCount,dimensions:geometry.extent,tests:'finite geometry, exact catalogue envelope, presets, independent surface/mesh, XRAY and restoration, private-content exclusion pass'},null,2))
