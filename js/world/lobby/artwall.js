'use strict';
/* 로비: 뒷벽(빛의 문틀과 안내 간판)과 천장 조명 */
function glowLine(g, pts, radius, mat){
  const c = new THREE.CatmullRomCurve3(pts.map(p => V3(...p)), false, 'catmullrom', .12);
  return mesh(g, new THREE.TubeGeometry(c, pts.length*10, radius, 8, false), mat);
}
/* 바닥에서 올라와 둥글게 꺾이는 문틀 모양의 점들 */
function portalPts(x0, x1, top, r, z){
  const pts = [[x0,.05,z],[x0,(top-r)*.5,z]];
  for (let i=0;i<=8;i++){ const a = (180 - i*11.25)*DEG; pts.push([x0+r+Math.cos(a)*r, top-r+Math.sin(a)*r, z]); }
  pts.push([(x0+x1)/2, top, z]);
  for (let i=0;i<=8;i++){ const a = (90 - i*11.25)*DEG; pts.push([x1-r+Math.cos(a)*r, top-r+Math.sin(a)*r, z]); }
  pts.push([x1,(top-r)*.5,z],[x1,.05,z]);
  return pts;
}
function buildArtWall(g){
  const B = new Batch();
  B.box(8.0, 4.35, .32, M.panel, -.1, 2.175, -4.24);
  for (const y of [.62,1.24,1.86,2.48]) B.box(7.5,.008,.012, M.panelDeep, -.1, y, -4.075);
  B.box(8.0,.09,.12, M.navy, -.1,.045,-4.03);
  B.box(8.0,.018,.025, M.cyan, -.1,.1,-3.99);
  B.box(.05,4.35,.42, M.metal, -4.125,2.175,-4.2); B.box(.05,4.35,.42, M.metal, 3.925,2.175,-4.2);
  B.flush(g, { receive:true });
  glowLine(g, portalPts(-3.82, 3.62, 3.72, .95, -4.03), .016, M.cyan);
  glowLine(g, portalPts(-3.6, 3.4, 3.55, .8, -4.045), .008, M.blue);
  for (const x of [-3.2,3.0]) decal(g, 1.4,3.1, additive('#6fd0ff', .12, washTex), x,2.0,-4.0, 0);
  /* 벽 디스플레이(슬라이드 베너)를 거는 경우에는 간판의 높이를 줄인다 */
  const short = liveBanners('slideBanners').length > 0;
  const tall = short ? .82 : 1.46, mid = short ? 3.31 - tall/2 : 2.5;
  decal(g, 6.2, short ? 1.9 : 2.6, additive('#7fc4ff', .3), 0,mid,-3.98, 0);
  const slab = mesh(g, roundedSlab(4.9,tall,.09,.12), M.white, 0,mid,-3.9); slab.castShadow = true; slab.receiveShadow = true;
  mesh(g, new THREE.BoxGeometry(4.3,.014,.012), M.blue, 0,mid-tall/2-.04,-3.88);
  label(g, 4.6, tall*.94, (x,W,H)=>{
    const rows = short ? [[.33,.34,'국립중앙박물관'],[.76,.17,'세계 학술 연구 발표전']] : [[.27,.24,'국립중앙박물관'],[.57,.13,'세계 학술 연구 발표전'],[.77,.065,'WORLD RESEARCH EXPOSITION'],[.91,.055,'가상 전시 · 국립중앙박물관과 관계없는 창작 공간입니다']];
    rows.forEach(([y,s,str],i) => text(x,str,W/2,H*y,H*s, i === 0 ? '#14233b' : i === 1 ? '#1747c9' : '#4b6283',
      { f: i === 0 ? F_SERIF : i === 2 && !short ? F_EN : F_KR, w:500, sp:H*s*(i === 2 ? .35 : .06), max:W*.94 }));
  }, 0,mid,-3.848, 0, 2048);
}

function buildCanopy(g){
  const B = new Batch();
  B.box(7.35,.06,5.85, M.plaster, 0,3.87,-1.18);
  B.box(7.35,.1,.05, M.metal, 0,3.84,1.745);
  B.flush(g);
  /* 천장의 흐르는 빛 줄 */
  [[-2.9,.0],[-1.2,1.7],[.9,3.3]].forEach(([z,phase],n) => {
    const pts = []; for (let i=0;i<=24;i++){ const x = lerp(-3.5,3.5,i/24); pts.push([x, 3.825, z + Math.sin(x*.9+phase)*.42]); }
    glowLine(g, pts, .022, n === 1 ? M.cyan : M.light);
  });
  /* 펜던트: 물결 모양으로 매달린 빛 막대 */
  const R = new Batch(), W = new Batch();
  for (let i=0;i<23;i++){
    const x = -1.15 + i*.105, z = -1.7 + Math.sin(i*.55)*.16, len = .16 + .06*Math.cos(i*.4), y = 3.28 + Math.sin(i*.42)*.14;
    R.add(new THREE.CylinderGeometry(.0018,.0018,3.84-y,6), M.metal, x,(3.84+y)/2,z);
    W.add(new THREE.CylinderGeometry(.011,.011,len,10), i%2 ? M.cyan : M.light, x,y-len/2,z);
  }
  R.flush(g); W.flush(g);
  decal(g, 3.0,.8, additive('#8fdcff',.18), -.0,3.15,-1.66, 0);
}
