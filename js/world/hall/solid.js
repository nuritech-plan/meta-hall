'use strict';
/* 그림·글자를 옆면까지 막힌 두꺼운 덩어리로 만든다.
   투명한 배경이 있는 그림의 윤곽선을 따서(마칭 스퀘어), 속이 빈 곳(O, 8 같은 글자)까지 살려 THREE.ExtrudeGeometry 로 밀어 올린다. */

/* 마스크(1 = 그림이 있는 칸)의 윤곽선들. 바깥 윤곽과 그 안의 구멍을 짝지어 돌려준다. 좌표 단위는 칸 */
function traceMask(mask, w, h, eps){
  const idx = (x,y) => (x < 0 || y < 0 || x >= w || y >= h) ? 0 : mask[y*w + x];
  /* 칸(x,y)을 네 모서리로 보고 윤곽 조각을 만든다. 조각의 방향은 "그림이 있는 쪽이 같은 쪽"이 되게 맞춘다 */
  const next = new Map();
  const key = (a,b) => a + ',' + b;
  const P = { T:(x,y)=>[2*x+1,2*y], R:(x,y)=>[2*x+2,2*y+1], B:(x,y)=>[2*x+1,2*y+2], L:(x,y)=>[2*x,2*y+1] };
  const C = { TL:(x,y)=>[2*x,2*y], TR:(x,y)=>[2*x+2,2*y], BR:(x,y)=>[2*x+2,2*y+2], BL:(x,y)=>[2*x,2*y+2] };
  const around = { TL:['T','L'], TR:['T','R'], BR:['R','B'], BL:['B','L'] };
  const link = (p, q, ref, sign) => {
    const cr = (q[0]-p[0])*(ref[1]-p[1]) - (q[1]-p[1])*(ref[0]-p[0]);
    const fwd = (cr > 0) === (sign > 0);
    const a = fwd ? p : q, b = fwd ? q : p;
    next.set(key(a[0],a[1]), b);
  };
  for (let y = -1; y < h; y++) for (let x = -1; x < w; x++){
    const v = { TL:idx(x,y), TR:idx(x+1,y), BR:idx(x+1,y+1), BL:idx(x,y+1) };
    const on = Object.keys(v).filter(k => v[k]), n = on.length;
    if (n === 0 || n === 4) continue;
    const single = (c, sign) => link(P[around[c][0]](x,y), P[around[c][1]](x,y), C[c](x,y), sign);
    if (n === 1) single(on[0], 1);
    else if (n === 3) single(Object.keys(v).find(k => !v[k]), -1);
    else if (n === 2){
      if ((v.TL && v.BR) || (v.TR && v.BL)) on.forEach(c => single(c, 1));      // 대각선: 두 모서리를 따로 떼어 본다
      else {
        const a = C[on[0]](x,y), b = C[on[1]](x,y), mid = [(a[0]+b[0])/2, (a[1]+b[1])/2];
        const top = v.TL && v.TR, bottom = v.BL && v.BR;
        link((top || bottom) ? P.L(x,y) : P.T(x,y), (top || bottom) ? P.R(x,y) : P.B(x,y), mid, 1);
      }
    }
  }
  /* 조각을 이어 닫힌 윤곽으로 */
  const loops = [], seen = new Set();
  for (const [k0] of next){
    if (seen.has(k0)) continue;
    const pts = []; let k = k0, guard = 0;
    while (k && !seen.has(k) && guard++ < 400000){
      seen.add(k); const [a,b] = k.split(',').map(Number); pts.push([a/2, b/2]);
      const nx = next.get(k); k = nx ? key(nx[0],nx[1]) : null;
    }
    if (pts.length >= 3) loops.push(pts);
  }
  const area = p => { let s = 0; for (let i = 0; i < p.length; i++){ const a = p[i], b = p[(i+1)%p.length]; s += a[0]*b[1] - b[0]*a[1]; } return s/2; };
  const inside = (pt, p) => { let c = false; for (let i = 0, j = p.length-1; i < p.length; j = i++){ const a = p[i], b = p[j]; if ((a[1] > pt[1]) !== (b[1] > pt[1]) && pt[0] < (b[0]-a[0])*(pt[1]-a[1])/(b[1]-a[1]) + a[0]) c = !c; } return c; };
  /* 윤곽선을 단순하게 (Douglas–Peucker): 닫힌 선이므로 가장 먼 두 점에서 나눈다 */
  const dp = (pts, e) => {
    const keep = new Uint8Array(pts.length), line = (i,j) => {
      const stack = [[i,j]];
      while (stack.length){
        const [a,b] = stack.pop(); let best = -1, bd = e;
        const A = pts[a], B = pts[b % pts.length], dx = B[0]-A[0], dy = B[1]-A[1], L = Math.hypot(dx,dy) || 1;
        for (let m = a+1; m < b; m++){ const q = pts[m % pts.length], d = Math.abs(dy*(q[0]-A[0]) - dx*(q[1]-A[1]))/L; if (d > bd){ bd = d; best = m; } }
        if (best >= 0){ keep[best % pts.length] = 1; stack.push([a,best],[best,b]); }
      }
    };
    let far = 0, fd = -1; for (let i = 1; i < pts.length; i++){ const d = (pts[i][0]-pts[0][0])**2 + (pts[i][1]-pts[0][1])**2; if (d > fd){ fd = d; far = i; } }
    keep[0] = 1; keep[far] = 1; line(0,far); line(far, pts.length);
    return pts.filter((_,i) => keep[i]);
  };
  const clean = loops.map(p => ({ pts:dp(p, eps), a:0 })).filter(l => l.pts.length >= 3).map(l => (l.a = area(l.pts), l)).filter(l => Math.abs(l.a) >= 3);
  if (!clean.length) return [];
  const big = clean.reduce((m,l) => Math.abs(l.a) > Math.abs(m.a) ? l : m), sgn = Math.sign(big.a);
  const outers = clean.filter(l => Math.sign(l.a) === sgn).map(l => ({ pts:l.pts, a:Math.abs(l.a), holes:[] }));
  for (const l of clean.filter(l => Math.sign(l.a) !== sgn)){
    let best = null; for (const o of outers) if (inside(l.pts[0], o.pts) && (!best || o.a < best.a)) best = o;
    if (best) best.holes.push(l.pts);
  }
  return outers;
}

/* 그림의 투명하지 않은 부분만 남긴 두꺼운 덩어리(Geometry). W, H 는 세계 단위의 가로·세로, depth 는 두께 */
function solidGeometry(art, W, H, depth){
  const k = Math.min(1, 380/Math.max(art.width, art.height)), mw = Math.max(2, Math.round(art.width*k)), mh = Math.max(2, Math.round(art.height*k));
  const small = canvas(mw, mh, (x,w,h) => x.drawImage(art,0,0,w,h));
  const d = small.getContext('2d', { willReadFrequently:true }).getImageData(0,0,mw,mh).data, mask = new Uint8Array(mw*mh);
  for (let i = 0; i < mask.length; i++) mask[i] = d[i*4+3] > 127 ? 1 : 0;
  let eps = .6, shapes = [];
  for (let t = 0; t < 4; t++, eps *= 1.8){
    shapes = traceMask(mask, mw, mh, eps);
    if (shapes.reduce((s,o) => s + o.pts.length + o.holes.reduce((a,h) => a + h.length, 0), 0) <= 5000) break;
  }
  if (!shapes.length) return null;
  const sx = W/mw, sy = H/mh, V = p => new THREE.Vector2((p[0] + .5 - mw/2)*sx, (mh/2 - p[1] - .5)*sy);
  const list = shapes.map(o => { const s = new THREE.Shape(o.pts.map(V)); o.holes.forEach(h => s.holes.push(new THREE.Path(h.map(V)))); return s; });
  const bev = Math.min(.014, depth*.1);
  const geo = new THREE.ExtrudeGeometry(list, { depth, bevelEnabled:true, bevelThickness:bev, bevelSize:bev*.7, bevelOffset:-bev*.5, bevelSegments:3, curveSegments:6, steps:1 });
  geo.translate(0, 0, -depth/2);
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  if (uv) for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i)/W + .5, pos.getY(i)/H + .5);
  geo.userData.bevel = bev;
  return geo;
}
/* 투명한 가장자리의 색이 어둡게 번지지 않도록, 그림 가장자리의 색을 바깥으로 조금 퍼뜨린 질감용 캔버스 */
function bleedCanvas(art, passes=8){
  const w = art.width, h = art.height, out = canvas(w, h), x = out.getContext('2d', { willReadFrequently:true });
  x.drawImage(art,0,0); const img = x.getImageData(0,0,w,h), d = img.data;
  const solid = new Uint8Array(w*h); for (let i = 0; i < solid.length; i++) solid[i] = d[i*4+3] > 127 ? 1 : 0;
  for (let p = 0; p < passes; p++){
    const add = [];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++){
      const o = j*w + i; if (solid[o]) continue;
      for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const a = i+dx, b = j+dy; if (a >= 0 && b >= 0 && a < w && b < h && solid[b*w+a]){ add.push(o, b*w+a); break; } }
    }
    for (let n = 0; n < add.length; n += 2){ const o = add[n]*4, s = add[n+1]*4; d[o] = d[s]; d[o+1] = d[s+1]; d[o+2] = d[s+2]; d[o+3] = 255; solid[add[n]] = 1; }
  }
  for (let i = 0; i < solid.length; i++) d[i*4+3] = 255;
  x.putImageData(img,0,0); return out;
}
