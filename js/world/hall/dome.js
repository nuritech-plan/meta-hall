'use strict';
/* 원형 돔 전시장: 돔, 바닥, 입구 통로, 내리막길, 낮은 원형 단상 */
const RAMP_W = 3.6;
/* 돔 안쪽의 높이 y 에서의 반지름 */
const domeR = y => HALL.R*Math.sqrt(Math.max(1 - Math.pow(y/HALL.H,2), 0));

function domeGeometry(){
  const nu = 160, nv = 56, pos = [], col = [], idx = [], inDoor = [];
  const low = new THREE.Color('#1b3a6e'), high = new THREE.Color('#040a18'), c = new THREE.Color();
  for (let j=0;j<=nv;j++){
    const e = j/nv*PI/2, y = HALL.H*Math.sin(e), r = HALL.R*Math.cos(e);
    for (let i=0;i<=nu;i++){
      const a = i/nu*TAU, x = Math.sin(a)*r, z = Math.cos(a)*r, w = hallWorld(x,y,z);
      pos.push(x,y,z); c.copy(low).lerp(high, smooth(j/nv*1.25)); col.push(c.r,c.g,c.b);
      inDoor.push(w[0] > 3.9 && w[0] < 7.0 && w[1] > -.3 && w[1] < 3.9 && w[2] > -16);   // 통로가 지나는 자리
    }
  }
  for (let j=0;j<nv;j++) for (let i=0;i<nu;i++){
    const a = j*(nu+1)+i, b = a+1, d = a+nu+1, f = d+1;
    if (inDoor[a] || inDoor[b] || inDoor[d] || inDoor[f]) continue;
    idx.push(a,b,f, a,f,d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col,3));
  g.setIndex(idx); return g;
}
function flatRing(g, r, tube, mat, y){ const m = mesh(g, new THREE.TorusGeometry(r,tube,8,180), mat, 0,y,0); m.rotation.x = PI/2; return m; }

let hallSign = null;          // 맞은편의 전시회 이름. 발표물을 크게 볼 때는 흐리게 한다
function buildDome(g){
  const dm = basic({ vertexColors:true, side:THREE.DoubleSide }); dm.toneMapped = false;
  mesh(g, domeGeometry(), dm);
  const rib = glowMat('#2f5fc4', .9), cyan = glowMat('#35d6e8', .85), white = glowMat('#cfe6ff', 1);
  /* 세로 골조와 가로 빛 고리 */
  const B = new Batch();
  for (let k=0;k<16;k++){
    const a = (k+.5)/16*TAU, pts = [];
    for (let i=0;i<=24;i++){ const y = HALL.H*Math.sin(i/24*PI/2*.9), r = domeR(y)-.12; pts.push(V3(Math.sin(a)*r, y, Math.cos(a)*r)); }
    B.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, .045, 6, false), rib);
  }
  B.flush(g);
  flatRing(g, domeR(1.1)-.15, .05, cyan, 1.1);
  flatRing(g, domeR(10.2)-.15, .045, rib, 10.2);
  flatRing(g, domeR(14.2)-.1, .07, white, HALL.H*.945);
  flatRing(g, domeR(14.8)-.1, .04, cyan, HALL.H*.975);
  /* 별빛 점 */
  const sp = [];
  for (let i=0;i<700;i++){ const a = rnd(TAU), y = rnd(5.5, HALL.H*.96), r = domeR(y)-.2;
    const x = Math.sin(a)*r, z = Math.cos(a)*r, w = hallWorld(x,y,z); if (w[2] > -18) continue; sp.push(x,y,z); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp,3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color:'#bcd8ff', size:.11, transparent:true, opacity:.8, depthWrite:false })); g.add(stars);
  /* 벽 아랫부분의 빛 기둥 */
  const P = new Batch(), post = glowMat('#1e5bff', .75);
  for (let k=0;k<32;k++){
    const a = (k+.5)/32*TAU; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < .2) continue;
    const r = HALL.R - .7;
    P.box(.16,2.6,.16, post, Math.sin(a)*r, 1.4, Math.cos(a)*r, a);
  }
  P.flush(g);
  /* 입구 맞은편의 전시회 이름 */
  const tc = canvas(2048,384,(x,W,H)=>{
    text(x,'국립중앙박물관',W/2,H*.2,H*.2,'#9fd8ff',{f:F_SERIF,w:500,sp:H*.06});
    text(x,'세계 학술 연구 발표전',W/2,H*.53,H*.32,'#ffffff',{w:500,sp:H*.03,max:W*.96});
    text(x,'WORLD RESEARCH EXPOSITION',W/2,H*.86,H*.14,'#35d6e8',{f:F_EN,w:500,sp:H*.07});
  });
  const tm = basic({ map:tex(tc), transparent:true, depthWrite:false }); tm.toneMapped = false; hallSign = tm;
  plane(g, 20,3.75, tm, 0,6.9,-22.4);
  /* 바닥 */
  const floor = mesh(g, new THREE.CircleGeometry(HALL.R,128), std({ color:'#172640', roughness:.32, metalness:.35, envMapIntensity:.5 }), 0,0,0);
  floor.rotation.x = -PI/2; floor.receiveShadow = false;
  for (const [r,t,m] of [[14,.025,rib],[18.5,.02,rib],[23,.035,cyan]]) flatRing(g, r, t, m, .012);
}

function buildDais(g){
  const top = std({ color:'#8696ad', roughness:.34, metalness:.25, envMapIntensity:.6 }), side = std({ color:'#d5deea', roughness:.4, metalness:.2 });
  const cyan = glowMat('#35d6e8', 1.1), blue = glowMat('#2f6bff', 1);
  const h = HALL.daisH, R = HALL.daisR;
  mesh(g, new THREE.CylinderGeometry(R+.45, R+.45, h*.5, 128), side, 0, h*.25, 0);       // 한 단 계단
  mesh(g, new THREE.CylinderGeometry(R, R, h, 128), [side, top, side], 0, h/2, 0);
  flatRing(g, R+.45, .025, blue, h*.5+.008);
  flatRing(g, R-.06, .035, cyan, h+.01);
  flatRing(g, 7.4, .014, blue, h+.008);
  flatRing(g, 2.5, .022, cyan, h+.01);
  flatRing(g, 2.2, .008, blue, h+.008);
  decal(g, 7,7, additive('#2f8bff',.16), 0,h+.02,0);
}

function buildEntryWay(g){
  /* 내리막길: 전시장 좌표에서 만든다 */
  const white = std({ color:'#c9d4e2', roughness:.45, metalness:.15 }), under = std({ color:'#5a6c88', roughness:.7 });
  const cyan = glowMat('#35d6e8', 1.1), metal = std({ color:'#b9c5d2', metalness:1, roughness:.3 });
  const glass = phy({ color:'#bfe8ff', transparent:true, opacity:.12, roughness:.05, envMapIntensity:1.4, depthWrite:false, side:THREE.DoubleSide });
  const { rampTop:z1, rampFoot:z0 } = HALL, top = -HALL.y, W = RAMP_W/2;
  const yAt = z => top*(z - z0)/(z1 - z0);
  const deck = surf(1,24,(u,v) => { const z = lerp(z0,z1,v); return [lerp(W,-W,u), yAt(z)+.012, z]; });
  white.side = THREE.DoubleSide; under.side = THREE.DoubleSide;
  mesh(g, deck, white);
  mesh(g, surf(1,24,(u,v) => { const z = lerp(z0,z1,v); return [lerp(-W,W,u), Math.max(yAt(z)-.22,.002), z]; }), under);
  for (const s of [-1,1]){
    const line = (dy, r, mat) => { const pts = []; for (let i=0;i<=12;i++){ const z = lerp(z0,z1,i/12); pts.push(V3(s*W, yAt(z)+dy, z)); } mesh(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 36, r, 8, false), mat); };
    line(.04,.03,cyan); line(1.02,.028,metal);
    mesh(g, surf(1,24,(u,v) => { const z = lerp(z0,z1,v); return [s*W, yAt(z)+lerp(.05,1.0,u), z]; }), glass);
    mesh(g, surf(1,24,(u,v) => { const z = lerp(z0,z1,v); return [s*W, lerp(Math.max(yAt(z)-.22,.002), yAt(z)+.012, u), z]; }), under);
    for (const z of [15.4,19,22.2]) mesh(g, new THREE.CylinderGeometry(.09,.12,Math.max(yAt(z)-.2,.1),16), metal, s*(W-.35), yAt(z)/2-.1, z);
  }
  for (let i=1;i<8;i++){ const z = lerp(z0,z1,i/8), m = mesh(g, new THREE.BoxGeometry(RAMP_W*.7,.006,.05), cyan, 0, yAt(z)+.022, z); m.rotation.x = -Math.atan(top/(z1-z0)); }
  mesh(g, new THREE.BoxGeometry(RAMP_W,.2,1.5), white, 0, top-.112, z1+.74);        // 위쪽 발판
}
/* 로비 오른쪽 입구에서 돔으로 이어지는 통로 (전체 좌표) */
function buildCorridor(g){
  const B = new Batch(), z0 = -4.4, z1 = -13.1, L = z0 - z1, mid = (z0+z1)/2;
  B.box(3.1,.1,L, M.floor, 5.45,-.052,mid);
  B.box(.14,3.95,L, M.white, 3.83,1.92,mid); B.box(.14,3.95,L, M.white, 7.13,1.92,mid);
  B.box(3.44,.14,L, M.plaster, 5.45,3.96,mid);
  for (let z=-5.4; z>z1; z-=1.9){
    for (const x of [3.915,7.045]) B.box(.02,3.8,.07, M.cyan, x,1.9,z);
    B.box(3.1,.02,.07, M.cyan, 5.45,3.88,z);
  }
  /* 돔 쪽 끝의 문틀 */
  B.box(.5,4.7,.3, M.white, 3.62,1.95,z1); B.box(.5,4.7,.3, M.white, 7.34,1.95,z1);
  B.box(4.22,.6,.3, M.white, 5.48,4.2,z1);
  B.box(.04,3.9,.04, M.cyan, 3.88,1.95,z1-.17); B.box(.04,3.9,.04, M.cyan, 7.08,1.95,z1-.17); B.box(3.2,.04,.04, M.cyan, 5.48,3.9,z1-.17);
  B.flush(g);
}
