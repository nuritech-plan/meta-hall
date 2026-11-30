'use strict';
/* 도형 만들기 도구 */
/* ───────── 지오메트리 ───────── */
function surf(nu, nv, fn, closed){
  const pos = [], uv = [], idx = [];
  for (let j=0;j<=nv;j++) for (let i=0;i<=nu;i++){ const p = fn(i/nu, j/nv); pos.push(p[0],p[1],p[2]); uv.push(p.length>3?p[3]:i/nu, p.length>3?p[4]:j/nv); }
  for (let j=0;j<nv;j++) for (let i=0;i<nu;i++){ const a = j*(nu+1)+i, b = a+1, c = a+nu+2, d = a+nu+1; idx.push(a,b,c, a,c,d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(idx); g.computeVertexNormals();
  if (closed){
    const n = g.attributes.normal.array;
    for (let j=0;j<=nv;j++){
      const a = j*(nu+1)*3, b = (j*(nu+1)+nu)*3;
      const x = n[a]+n[b], y = n[a+1]+n[b+1], z = n[a+2]+n[b+2], l = Math.hypot(x,y,z) || 1;
      n[a] = n[b] = x/l; n[a+1] = n[b+1] = y/l; n[a+2] = n[b+2] = z/l;
    }
  }
  return g;
}
function catmull(p0,p1,p2,p3,t){ const t2=t*t, t3=t2*t; return .5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t2+(-p0+3*p1-3*p2+p3)*t3); }
/* rings: [y, 반폭, 반깊이, z오프셋, 초타원 지수] 를 부드럽게 이어 붙인 곡면 */
function loft(rings, nu=56, sub=6){
  const R = rings.map(r => [r[0], r[1], r[2]===undefined?r[1]:r[2], r[3]||0, r[4]||2]);
  const n = R.length - 1;
  const at = v => {
    const f = Math.min(v*n, n-1e-6), i = Math.floor(f), t = f - i;
    return [0,1,2,3,4].map(k => catmull(R[Math.max(i-1,0)][k], R[i][k], R[i+1][k], R[Math.min(i+2,n)][k], t));
  };
  return surf(nu, n*sub, (u,v) => {
    const r = at(v), a = (u-.5)*TAU, s = Math.sin(a), c = Math.cos(a), e = 2/r[4];
    return [ Math.max(r[1],0)*Math.sign(s)*Math.pow(Math.abs(s),e), r[0], r[3] + Math.max(r[2],0)*Math.sign(c)*Math.pow(Math.abs(c),e) ];
  }, true);
}
function mesh(parent, geo, mat, x=0, y=0, z=0){ const m = new THREE.Mesh(geo, mat); m.position.set(x,y,z); parent.add(m); return m; }
function limb(parent, A, B, radii, mat){
  const L = A.distanceTo(B), n = radii.length-1;
  const rings = [[-radii[0]*.6, .001]];
  radii.forEach((r,i)=>rings.push([L*i/n, r]));
  rings.push([L+radii[n]*.6, .001]);
  const thin = Math.max(...radii) < .01;                                  // 손가락처럼 가는 부위
  const m = mesh(parent, loft(rings, thin?10:28, thin?3:5), mat);
  m.position.copy(A); m.quaternion.setFromUnitVectors(V3(0,1,0), B.clone().sub(A).normalize()); return m;
}
const ball = (parent, r, mat, x,y,z, sx=1,sy=1,sz=1) => {
  const [a,b] = r < .012 ? [12,9] : r < .03 ? [20,14] : [32,24];        // 작은 구는 면을 적게
  const m = mesh(parent, new THREE.SphereGeometry(r,a,b), mat, x,y,z); m.scale.set(sx,sy,sz); return m; };

/* 정적 물체는 재질별로 합쳐 드로우콜을 줄인다 */
class Batch {
  constructor(){ this.map = new Map(); }
  add(geo, mat, x=0,y=0,z=0, rx=0,ry=0,rz=0){
    this.addMatrix(geo, mat, new THREE.Matrix4().compose(V3(x,y,z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)), V3(1,1,1)));
  }
  addMatrix(geo, mat, matrix){
    const g = geo.clone().applyMatrix4(matrix);
    if (!this.map.has(mat)) this.map.set(mat, []);
    this.map.get(mat).push(g);
  }
  box(w,h,d,mat,x,y,z,ry=0){ this.add(new THREE.BoxGeometry(w,h,d), mat, x,y,z, 0,ry,0); }
  flush(parent, o={}){
    for (const [mat, list] of this.map){
      const pos=[], nor=[], uv=[], idx=[]; let base = 0;
      for (const g of list){
        const p = g.attributes.position.array, n = g.attributes.normal.array, t = g.attributes.uv.array, cnt = g.attributes.position.count;
        for (let i=0;i<p.length;i++){ pos.push(p[i]); nor.push(n[i]); }
        for (let i=0;i<t.length;i++) uv.push(t[i]);
        if (g.index){ const a = g.index.array; for (let i=0;i<a.length;i++) idx.push(a[i]+base); }
        else for (let i=0;i<cnt;i++) idx.push(i+base);
        base += cnt;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor,3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2));
      g.setIndex(idx);
      const m = mesh(parent, g, mat); m.castShadow = !!o.cast; m.receiveShadow = !!o.receive;
    }
    this.map.clear();
  }
}
function shapeFrom(pts){ const s = new THREE.Shape(); pts.forEach((p,i)=> i ? s.lineTo(p[0],p[1]) : s.moveTo(p[0],p[1])); s.closePath(); return s; }
/* 모서리가 둥근 판 (가로 w, 세로 h, 두께 d), 중심 기준 */
function roundedSlab(w,h,d,r,bevel=.008){
  const pts = [], corner = (cx,cy,a0) => { for (let i=0;i<=8;i++){ const a = a0 + i/8*PI/2; pts.push([cx+Math.cos(a)*r, cy+Math.sin(a)*r]); } };
  const hw = w/2-bevel, hh = h/2-bevel;
  corner(hw-r,hh-r,0); corner(-hw+r,hh-r,PI/2); corner(-hw+r,-hh+r,PI); corner(hw-r,-hh+r,PI*1.5);
  const g = new THREE.ExtrudeGeometry(shapeFrom(pts), { depth:Math.max(d-bevel*2,.002), bevelEnabled:true, bevelThickness:bevel, bevelSize:bevel, bevelSegments:3 });
  g.translate(0,0,-(d-bevel*2)/2); return g;
}
function plane(parent, w,h, mat, x,y,z, rx=0,ry=0,rz=0){ const m = mesh(parent, new THREE.PlaneGeometry(w,h), mat, x,y,z); m.rotation.set(rx,ry,rz); return m; }
function decal(parent, w,h, mat, x,y,z, rx=-PI/2, ry=0){ const m = plane(parent,w,h,mat,x,y,z,rx,ry,0); m.renderOrder = 2; reflectHidden.push(m); return m; }
let shadowMat;
function contactShadow(parent,x,z,w,d,o=.6){
  if (!shadowMat) shadowMat = {};
  const k = o.toFixed(2); if (!shadowMat[k]) shadowMat[k] = basic({ map:shadowTex, transparent:true, opacity:o, depthWrite:false });
  return decal(parent, w,d, shadowMat[k], x,.006,z);
}
function label(parent, w,h, draw, x,y,z, ry=0, px=1024){
  const c = canvas(px, Math.round(px*h/w), draw);
  const m = basic({ map:tex(c), transparent:true, depthWrite:false }); m.toneMapped = false;
  return plane(parent, w,h, m, x,y,z, 0,ry,0);
}

/* 한 덩어리로 움직이는 부품들을 재질별로 합친다. keep 에 든 그룹(따로 움직이는 관절)은 건드리지 않는다 */
function mergeStatic(group, keep=[]){
  group.updateMatrixWorld();
  const inv = new THREE.Matrix4().copy(group.matrixWorld).invert(), B = new Batch(), order = new Map(), old = [];
  const walk = o => {
    for (const c of o.children){
      if (keep.includes(c)) continue;
      if (c.isMesh){ B.addMatrix(c.geometry, c.material, new THREE.Matrix4().copy(inv).multiply(c.matrixWorld)); if (c.renderOrder) order.set(c.material, c.renderOrder); }
      walk(c);
      if (c.isMesh || !c.children.length) old.push([o,c]);
    }
  };
  walk(group);
  old.forEach(([p,c]) => { if (p.remove) p.remove(c); else p.children.splice(p.children.indexOf(c),1); });
  const before = group.children.length;
  B.flush(group, { cast:true });
  group.children.slice(before).forEach(m => { if (order.has(m.material)) m.renderOrder = order.get(m.material); });
}
