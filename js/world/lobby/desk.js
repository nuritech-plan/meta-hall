'use strict';
/* 로비: 접수 데스크 */
function prism(outline, y0, y1, uScale=1){
  const n = outline.length, pos=[], uv=[], idx=[]; let len = 0; const L=[0];
  for (let i=1;i<=n;i++){ const a = outline[i-1], b = outline[i%n]; len += Math.hypot(b[0]-a[0], b[1]-a[1]); L.push(len); }
  for (let j=0;j<2;j++) for (let i=0;i<=n;i++){ const p = outline[i%n]; pos.push(p[0], j?y1:y0, p[1]); uv.push(L[i]/uScale, (j?y1:y0)/uScale); }
  for (let i=0;i<n;i++){ const a=i, b=i+1, c=n+1+i+1, d=n+1+i; idx.push(a,b,c, a,c,d); }
  const sides = new THREE.BufferGeometry();
  sides.setAttribute('position', new THREE.Float32BufferAttribute(pos,3)); sides.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2)); sides.setIndex(idx); sides.computeVertexNormals();
  const cp=[], cu=[], ci=[]; let cx=0, cz=0; outline.forEach(p=>{cx+=p[0]/n; cz+=p[1]/n;});
  cp.push(cx,y1,cz); cu.push(cx/uScale,-cz/uScale);
  outline.forEach(p=>{ cp.push(p[0],y1,p[1]); cu.push(p[0]/uScale,-p[1]/uScale); });
  for (let i=0;i<n;i++) ci.push(0, 1+i, 1+(i+1)%n);
  const cap = new THREE.BufferGeometry();
  cap.setAttribute('position', new THREE.Float32BufferAttribute(cp,3)); cap.setAttribute('uv', new THREE.Float32BufferAttribute(cu,2)); cap.setIndex(ci); cap.computeVertexNormals();
  return [sides, cap];
}
const DESK = { L:1.85, h:.31, zs:x => -1.62 - .22*Math.pow(x/1.85,2) };
function deskOutline(h){
  const { L, zs } = DESK, o = [];
  for (let i=0;i<=40;i++){ const x = lerp(-L,L,i/40); o.push([x, zs(x)+h]); }
  for (let i=1;i<20;i++){ const a = (90 - i*9)*DEG; o.push([L+Math.cos(a)*h, zs(L)+Math.sin(a)*h]); }
  for (let i=0;i<=40;i++){ const x = lerp(L,-L,i/40); o.push([x, zs(x)-h]); }
  for (let i=1;i<20;i++){ const a = (-90 - i*9)*DEG; o.push([-L+Math.cos(a)*h, zs(-L)+Math.sin(a)*h]); }
  return o;
}
function buildDesk(g){
  const B = new Batch(), h = DESK.h;
  const layer = (off,y0,y1,mat) => prism(deskOutline(h+off), y0, y1).forEach(q => B.add(q, mat));
  /* 바닥에서 떠 보이는 매끈한 흰 몸체: 아래 빛 틈, 가운데 푸른 띠, 얇은 상판 */
  layer(-.16, 0, .13, M.navy);
  layer(-.12, .115, .135, M.cyan);
  layer(-.055, .135, .36, M.white);
  layer(-.075, .36, .388, M.blue);
  layer(-.02, .388, .775, M.white);
  layer(-.06, .775, .815, M.navy);
  layer(.045, .815, .845, M.white);
  layer(.05, .845, .853, M.metal);
  B.flush(g, { cast:true, receive:true });

  const lx = .82, slope = -.44*lx/(DESK.L*DESK.L);
  const lg = new THREE.Group(); lg.position.set(lx, .58, DESK.zs(lx)+h-.012); lg.rotation.y = -Math.atan(slope); g.add(lg);
  label(lg, 1.2,.24, (x,W,H)=>{ text(x,'INFORMATION',W/2,H*.38,H*.4,'#1747c9',{f:F_EN,w:500,sp:H*.16}); text(x,'전시 안내',W/2,H*.8,H*.24,'#33496b',{sp:H*.1}); }, 0,0,.012);

  /* 소품: 떠 있는 지구 모형과 안내 태블릿 */
  const vx = 1.45, vz = DESK.zs(vx)-.03, P = new Batch();
  P.add(new THREE.CylinderGeometry(.09,.11,.03,32), M.navy, vx,.868,vz);
  P.add(new THREE.SphereGeometry(.085,24,18), M.cobalt, vx,1.05,vz);
  P.add(new THREE.TorusGeometry(.13,.004,8,64), M.cyan, vx,1.05,vz, PI/2-.35,.2,0);
  P.add(new THREE.TorusGeometry(.115,.0025,8,64), M.light, vx,1.05,vz, .5,.9,0);
  P.add(roundedSlab(.26,.18,.012,.015,.003), M.black, .35,.945,DESK.zs(.35)-.02, -.35,0,0);
  P.box(.22,.14,.002, M.blue, .35,.947,DESK.zs(.35)-.012);
  P.flush(g, { cast:true });
  contactShadow(g, 0, -1.74, 5.4, 1.35, .4);
  decal(g, 5.0,.75, additive('#40cfff',.24), 0,.009,-1.36);
}
