const fs = require('node:fs');
const vm = require('node:vm');

global.document = {
  getElementById: () => ({getContext: () => null, hidden: true, textContent: ''}),
  querySelectorAll: () => [],
};
const source = fs.readFileSync('le-cheval.mjs', 'utf8');
vm.runInThisContext(source + '\n;globalThis.meshData = {verts, triangleCount};');
fs.writeFileSync('mesh.bin', Buffer.from(meshData.verts.buffer));
console.log(meshData.triangleCount, 'triangles');
