const vm=require('vm'),fs=require('fs'),assert=require('assert');
const {test} = require('node:test');
const els={}, events={}, documentEvents={};
let frames = 0;
let bufdata=[],draws=[],attributes=[],uniforms={},raf;
const gl=new Proxy({getShaderParameter:()=>true,getProgramParameter:()=>true,getAttribLocation:(_p,name)=>({p:0,n:1,tone:2})[name],getUniformLocation:(_p,name)=>name,createBuffer:()=>({}),createShader:()=>({}),createProgram:()=>({}),bufferData:(_k,v)=>{assert(v instanceof Float32Array);assert(v.every(Number.isFinite));bufdata.push(v.length)},drawArrays:(...a)=>draws.push(a),vertexAttribPointer:(...a)=>attributes.push(a),TRIANGLES:4,LINES:1,uniform1f:(n,v)=>{assert(Number.isFinite(v));uniforms[n]=v},uniform2f:(n,...v)=>{assert(v.every(Number.isFinite));uniforms[n]=v},uniform2fv:(n,v)=>{assert(v.every(Number.isFinite));uniforms[n]=[...v]},uniform3fv:(n,v)=>{assert(v.every(Number.isFinite));uniforms[n]=[...v]}},{get:(o,k)=>k in o?o[k]:(typeof k==='string'&&k.toUpperCase()===k?1:()=>{})});
const mk=id=>els[id]??={id,hidden:true,textContent:'',getContext:()=>gl,getBoundingClientRect:()=>({width:1100,height:650,left:0,top:0}),setAttribute(k,v){this[k]=v},addEventListener(type, handler){events[type] = handler},setPointerCapture(){},classList:{toggle(){}}};
const html = fs.readFileSync('index.html', 'utf8');
for (const [, id, value] of html.matchAll(/<button id="([^"]+)"[^>]* aria-pressed="(true|false)"/g)) {
  mk(id).setAttribute('aria-pressed', value);
}
globalThis.document={getElementById:mk,addEventListener(type, handler){documentEvents[type]=handler}};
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
for(const id of ['horse-canvas','horse-lab','horse-meta','horse-error','horse-favorite','horse-face','horse-xray','horse-surface','horse-wire','horse-grid'])assert(html.includes('id="'+id+'"'));
assert(!/data:image|chatgpt\.site|CONVO NODE|ARTIFACTS INDEX/.test(html));

test('Every camera preset is selectable and manual movement clears its indicator', () => {
  const ids = ['front', 'back', 'side', 'top', 'scoop', 'favorite', 'face'];
  const angles = new Set();
  for (const id of ids) {
    mk('horse-' + id).onclick();
    raf(500);
    angles.add(uniforms.forward.join(','));
    for (const key of ids) {
      assert.strictEqual(mk('horse-' + key)['aria-pressed'], String(id === key));
    }
  }
  assert.strictEqual(angles.size, 7);
  events.keydown({key:'ArrowRight', preventDefault(){}});
  assert.strictEqual(mk('horse-face')['aria-pressed'], 'false');
});

test('Zoom buttons keep the readout in sync and reset restores View A', () => {
  mk('horse-reset').onclick();
  raf(520);
  assert.strictEqual(mk('horse-front')['aria-pressed'], 'true');
  assert.strictEqual(mk('zoom-level').textContent, '100%');
  mk('zoom-in').onclick();
  raf(540);
  near(uniforms.zoom, .97 * 1.2);
  assert.strictEqual(mk('zoom-level').textContent, '120%');
  mk('zoom-out').onclick();
  raf(560);
  near(uniforms.zoom, .97);
  assert.strictEqual(mk('zoom-level').textContent, '100%');
});

test('Hidden layers show a recovery hint and XRAY preserves that choice', () => {
  mk('horse-reset').onclick();
  mk('horse-surface').onclick();
  raf(580);
  assert.strictEqual(mk('horse-status').hidden, false);
  mk('horse-xray').onclick();
  raf(600);
  assert.strictEqual(mk('horse-status').hidden, true);
  mk('horse-xray').onclick();
  raf(620);
  assert.strictEqual(mk('horse-status').hidden, false);
  mk('horse-reset').onclick();
  raf(640);
  assert.strictEqual(mk('horse-status').hidden, true);
});

test('Fullscreen updates its label and supports Escape without native fullscreen', async () => {
  const full = mk('horse-full'), lab = mk('horse-lab');
  let expanded = false;
  lab.classList.toggle = (name, value) => {
    assert.strictEqual(name, 'expanded');
    expanded = value;
  };
  await full.onclick();
  assert(expanded);
  assert.strictEqual(full['aria-label'], 'Exit fullscreen');
  documentEvents.keydown({key:'Escape'});
  assert(!expanded);
  assert.strictEqual(full['aria-label'], 'Fullscreen');
  lab.requestFullscreen = () => { document.fullscreenElement = lab };
  document.exitFullscreen = () => { document.fullscreenElement = null };
  await full.onclick();
  documentEvents.fullscreenchange();
  assert.strictEqual(full['aria-label'], 'Exit fullscreen');
  await full.onclick();
  documentEvents.fullscreenchange();
  assert.strictEqual(full['aria-label'], 'Fullscreen');
});

test('Every renderer control exists once and runtime assets are relative', () => {
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  assert.strictEqual(new Set(ids).size, ids.length);
  for (const id of Object.keys(els)) assert(ids.includes(id), 'Missing ' + id);
  const assets = [...html.matchAll(/<(?:script|link) [^>]*(?:src|href)="([^"]+)"/g)].map(m => m[1]);
  assert.deepStrictEqual(assets.sort(), ['./icon.svg', './le-cheval.mjs', './style.css']);
  for (const file of assets) assert(fs.existsSync(file));
  assert(!/@import|url\(/i.test(fs.readFileSync('style.css', 'utf8')));
});

test('The public viewer exposes a self-hosted link preview without JavaScript', () => {
  const head = html.split('</head>')[0];
  const tags = Object.fromEntries([...head.matchAll(/<meta property="og:([^"]+)" content="([^"]+)"/g)]
    .map(([, name, value]) => [name, value]));
  assert.strictEqual(tags.url, 'https://andrewyu.co/cheval/');
  assert.match(tags.title, /Le Cheval/);
  assert(tags.description && tags['image:alt']);
  assert.strictEqual(tags['image:type'], 'image/jpeg');
  assert.strictEqual(tags['image:width'], '1200');
  assert.strictEqual(tags['image:height'], '627');
  assert.strictEqual(tags.image, tags.url + 'le-cheval-preview.jpg');
  const image = fs.readFileSync('le-cheval-preview.jpg');
  assert.strictEqual(image.readUInt16BE(0), 0xffd8);
  assert(image.length < 5_000_000);
});
