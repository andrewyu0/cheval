const vm=require('vm'),fs=require('fs'),assert=require('assert');
const els={};
let bufdata=[],draws=[],attributes=[],uniforms={},raf;
const gl=new Proxy({getShaderParameter:()=>true,getProgramParameter:()=>true,getAttribLocation:(_p,name)=>({p:0,n:1,tone:2})[name],getUniformLocation:(_p,name)=>name,createBuffer:()=>({}),createShader:()=>({}),createProgram:()=>({}),bufferData:(_k,v)=>{assert(v instanceof Float32Array);assert(v.every(Number.isFinite));bufdata.push(v.length)},drawArrays:(...a)=>draws.push(a),vertexAttribPointer:(...a)=>attributes.push(a),TRIANGLES:4,LINES:1,uniform1f:(n,v)=>{assert(Number.isFinite(v));uniforms[n]=v},uniform2f:(n,...v)=>{assert(v.every(Number.isFinite));uniforms[n]=v},uniform2fv:(n,v)=>{assert(v.every(Number.isFinite));uniforms[n]=[...v]},uniform3fv:(n,v)=>{assert(v.every(Number.isFinite));uniforms[n]=[...v]}},{get:(o,k)=>k in o?o[k]:(typeof k==='string'&&k.toUpperCase()===k?1:()=>{})});
const mk=id=>els[id]??={id,hidden:true,textContent:'',getContext:()=>gl,getBoundingClientRect:()=>({width:1100,height:650,left:0,top:0}),setAttribute(k,v){this[k]=v},addEventListener(){},setPointerCapture(){},classList:{toggle(){}}};
globalThis.document={getElementById:mk,addEventListener(){}};
globalThis.window={addEventListener(){}};
globalThis.devicePixelRatio=1;globalThis.ResizeObserver=class{observe(){}};
globalThis.requestAnimationFrame=fn=>{raf=fn};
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
const html=fs.readFileSync('index.html','utf8');
for(const id of ['horse-canvas','horse-lab','horse-meta','horse-error','horse-favorite','horse-face','horse-xray','horse-surface','horse-wire','horse-grid'])assert(html.includes('id="'+id+'"'));
assert(!/data:image|chatgpt\.site|CONVO NODE|ARTIFACTS INDEX/.test(html));
console.log(JSON.stringify({triangles:geometry.triangleCount,dimensions:geometry.extent,tests:'finite geometry, exact catalogue envelope, presets, independent surface/mesh, XRAY and restoration, private-content exclusion pass'},null,2))
