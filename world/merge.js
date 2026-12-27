// Join shapes into one mesh, keeping only the attributes they all share.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function merge(list) {
  const flat = list.map(g => g.index ? g.toNonIndexed() : g), keep = ['position', 'normal', 'uv', 'color', 'wing'].filter(k => flat.every(g => g.attributes[k]));
  return mergeGeometries(flat.map(g => { const n = new THREE.BufferGeometry(); keep.forEach(k => n.setAttribute(k, g.attributes[k])); return n; }));
}
