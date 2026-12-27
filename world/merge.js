// Join shapes into one mesh, keeping only the attributes they all share.
import * as THREE from 'three';

export function merge(list) {
  const flat = list.map(g => g.index ? g.toNonIndexed() : g), out = new THREE.BufferGeometry(), total = flat.reduce((n, g) => n + g.attributes.position.count, 0);
  for (const k of ['position', 'normal', 'uv', 'color', 'wing']) {
    if (!flat.every(g => g.attributes[k])) continue;
    const size = flat[0].attributes[k].itemSize, all = new Float32Array(total * size); let at = 0;
    for (const g of flat) { all.set(g.attributes[k].array, at); at += g.attributes[k].count * size; }
    out.setAttribute(k, new THREE.BufferAttribute(all, size));
  }
  return out;
}
