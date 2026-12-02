'use strict';
/* 전시장: 우주 한가운데의 어두운 유리 돔. 별과 은하, 금속 골조, 바닥, 입구 통로, 내리막길, 낮은 원형 단상 */
const RAMP_W = 3.6;
const hallMirrorHide = [];                    // 단상 반사를 그릴 때 숨기는 것 (engine/reflection.js)
/* 돔 안쪽의 높이 y 에서의 반지름 */
const domeR = y => HALL.R*Math.sqrt(Math.max(1 - Math.pow(y/HALL.H,2), 0));
/* 통로가 돔을 뚫고 지나는 자리 (전시장 좌표) */
function inDoor(x, y, z){ const w = hallWorld(x,y,z); return w[0] > 3.2 && w[0] < 7.8 && w[1] > -.5 && w[1] < 4.6 && w[2] > -19; }

/* ── 돔 밖의 우주 ── */
function buildSky(g){
  const c = canvas(2048,1024,(x,W,H)=>{
    x.fillStyle = '#010206'; x.fillRect(0,0,W,H);
    const tints = ['70,110,255','150,80,215','50,160,210','90,80,190'];
    const band = u => H*.4 + Math.sin(u/W*TAU + .7)*H*.13;
    for (let i=0;i<230;i++){ const u = rnd(W); blob(x, u, band(u) + rnd(-90,90)*rnd(), rnd(24,150), tints[i%tints.length], rnd(.008,.032)); }
    for (let i=0;i<40;i++){ const u = rnd(W); blob(x, u, band(u) + rnd(-30,30), rnd(18,70), '2,3,8', rnd(.1,.3)); }       // 어두운 성간 먼지
    for (let i=0;i<3600;i++){ const u = rnd(W); x.fillStyle = `rgba(190,210,255,${rnd(.04,.3)})`; x.fillRect(u, band(u) + rnd(-110,110)*rnd(), 1.1, 1.1); }
  });
  const sm = basic({ map:tex(c), side:THREE.BackSide, depthWrite:false }); sm.toneMapped = false;
  mesh(g, new THREE.SphereGeometry(240,64,32), sm).renderOrder = 10;       // 다른 물체를 그린 뒤, 비어 있는 곳만
  const tint = ['#ffffff','#bcd4ff','#9fc4ff','#ffe7c4','#d9c8ff'].map(h => new THREE.Color(h));
  for (const [n,size,lo,hi] of [[2600,1.2,.18,.7],[520,1.9,.35,.85],[70,3,.7,1]]){
    const pos = [], col = [];
    for (let i=0;i<n;i++){
      const y = rnd(-1,1), a = rnd(TAU), r = Math.sqrt(1-y*y), k = rnd(lo,hi), t = tint[Math.floor(rnd(tint.length - .001))];
      pos.push(Math.cos(a)*r*190, y*190, Math.sin(a)*r*190); col.push(t.r*k, t.g*k, t.b*k);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos,3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col,3));
    const m = new THREE.PointsMaterial({ size, sizeAttenuation:false, vertexColors:true, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending });
    m.toneMapped = false;
    const p = new THREE.Points(geo, m); p.renderOrder = -9; g.add(p);
  }
}

/* ── 유리 돔: 거의 투명한 곡면에 흐릿한 반사광 ── */
function shellGeometry(){
  const nu = 144, nv = 48, pos = [], idx = [], skip = [];
  for (let j=0;j<=nv;j++){
    const e = j/nv*PI/2, y = HALL.H*Math.sin(e), r = HALL.R*Math.cos(e);
    for (let i=0;i<=nu;i++){ const a = i/nu*TAU, x = Math.sin(a)*r, z = Math.cos(a)*r; pos.push(x,y,z); skip.push(inDoor(x,y,z)); }
  }
  for (let j=0;j<nv;j++) for (let i=0;i<nu;i++){
    const a = j*(nu+1)+i, b = a+1, d = a+nu+1, f = d+1;
    if (skip[a] || skip[b] || skip[d] || skip[f]) continue;
    idx.push(a,b,f, a,f,d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); return g;
}
function shellMaterial(){
  const m = new THREE.ShaderMaterial({
    uniforms:{ H:{ value:HALL.H } },
    vertexShader:`varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader:`uniform float H; varying vec3 vP;
      float bell(float x){ return exp(-x*x); }
      void main(){
        float az = atan(vP.x, vP.z), el = clamp(vP.y / H, 0.0, 1.0);
        float band = bell((el - 0.27 - 0.05*sin(az*2.0))*24.0) * (0.5 + 0.5*sin(az*3.0 + 1.0)) + 0.5*bell((el - 0.6)*36.0) * (0.5 + 0.5*sin(az*2.0 + 4.0));
        float glare = pow(max(0.0, cos(az - 2.45)), 26.0) * bell((el - 0.5)*3.6) + 0.7*pow(max(0.0, cos(az + 2.3)), 40.0) * bell((el - 0.36)*4.4);
        float streak = pow(max(0.0, sin(az*7.0 + el*9.0)), 44.0) * (1.0 - el);
        float a = band*0.085 + glare*0.11 + streak*0.06 + 0.012*(1.0 - el);
        gl_FragColor = vec4(mix(vec3(0.05,0.17,0.55), vec3(0.4,0.65,1.0), glare), a);
        #include <colorspace_fragment>
      }`,
    transparent:true, depthWrite:false, side:THREE.DoubleSide, forceSinglePass:true });
  m.toneMapped = false; return m;
}
/* ── 금속 골조: 삼각형으로 엮은 지오데식. 위로 갈수록 어둠에 묻힌다 ── */
function buildFrame(g){
  const rows = [[0,44],[8,44],[17,42],[26,38],[36,32],[46,26],[57,20],[68,14],[78,8]];     // [올려다본 각도(°), 한 바퀴의 칸 수]
  const mats = [['#7388b4',.95,'#0c1830'],['#52648c',.7,'#081226'],['#38466a',.45,'#040a17']]
    .map(([c,e,glow]) => metal(c, { roughness:.28, envMapIntensity:e, emissive:new THREE.Color(glow), emissiveIntensity:.8 }));
  const dot = [glowMat('#4fc8f0',.8), glowMat('#2f7fc8',.6)];
  const nodes = rows.map(([deg,n],j) => Array.from({ length:n }, (_,i) => {
    const e = deg*DEG, a = (i + .5*(j%2))/n*TAU;
    return { a, p:V3(Math.sin(a)*(HALL.R-.25)*Math.cos(e), (HALL.H-.2)*Math.sin(e) + .05, Math.cos(a)*(HALL.R-.25)*Math.cos(e)) };
  }));
  const B = new Batch();
  const clear = (a, b) => { for (let i=0;i<=14;i++){ const p = a.clone().lerp(b, i/14); if (inDoor(p.x,p.y,p.z)) return false; } return true; };
  const edge = (a, b, r, j) => { if (clear(a,b)) bond(B, a, b, r, mats[Math.min(Math.floor(j/3),2)]); };
  nodes.forEach((row,j) => {
    row.forEach((o,i) => {
      if (j) edge(o.p, row[(i+1)%row.length].p, .07 - j*.004, j);
      const below = nodes[j-1];
      if (below){
        const near = below.slice().sort((u,v) => Math.cos(v.a - o.a) - Math.cos(u.a - o.a));
        for (const u of near.slice(0,2)) edge(u.p, o.p, .06 - j*.0035, j);
      }
      if (!inDoor(o.p.x,o.p.y,o.p.z)){
        B.add(new THREE.SphereGeometry(.17 - j*.009,8,6), mats[Math.min(Math.floor(j/3),2)], o.p.x,o.p.y,o.p.z);
        if (j > 0 && j < 6 && (i*3 + j) % 7 === 0) B.add(new THREE.SphereGeometry(.075,8,6), dot[j < 3 ? 0 : 1], o.p.x*.995,o.p.y,o.p.z*.995);
      }
    });
  });
  const top = V3(0, HALL.H - .2, 0);
  nodes[nodes.length-1].forEach(o => edge(o.p, top, .03, 8));
  B.flush(g);
}

let hallSign = null;          // 맞은편의 전시관 이름. 발표물을 크게 볼 때는 흐리게 한다
function buildDome(g){
  const sky = new THREE.Group(); g.add(sky); hallMirrorHide.push(sky);
  buildSky(sky);
  buildFrame(g);
  const shell = mesh(g, shellGeometry(), shellMaterial()); shell.renderOrder = -5; hallMirrorHide.push(shell);
  /* 입구 맞은편의 전시관 이름 */
  const tc = canvas(2048,512,(x,W,H)=>{
    x.save(); x.shadowColor = 'rgba(70,170,255,.9)'; x.shadowBlur = 40;
    const N = CONTENT.names;
    text(x,N.hall,W/2,H*.38,H*.5, lin(x,0,H*.16,0,H*.62,['#ffffff','#cfe0fa','#6a88c0','#f6faff','#7ba0d4']), { f:F_EN, w:600, sp:H*.03, max:W*.94 });
    x.restore();
    text(x,N.event,W/2,N.sub.trim() ? H*.76 : H*.82,H*.12,'#b4dcf8',{ sp:H*.04, max:W*.9 });
    if (N.sub.trim()) text(x,N.sub.trim().toUpperCase(),W/2,H*.93,H*.065,'#4fa6cc',{ f:F_EN, w:500, sp:H*.05, max:W*.9 });
  });
  const tm = basic({ map:tex(tc), transparent:true, depthWrite:false, opacity:.85 }); tm.toneMapped = false; hallSign = tm;
  plane(g, 22,5.5, tm, 0,8.8,-30);
  /* 바닥: 검은 유리. 아주 조금 비쳐서 발아래로도 별이 어른거린다 */
  const floor = mesh(g, new THREE.CircleGeometry(HALL.R,128), phy({ color:'#060b16', metalness:.85, roughness:.2, envMap:ENV_SPACE, envMapIntensity:.2, transparent:true, opacity:.9 }), 0,0,0);
  floor.rotation.x = -PI/2; floor.renderOrder = -4; hallMirrorHide.push(floor);
  const inlay = new THREE.Group(); g.add(inlay); hallMirrorHide.push(inlay);
  for (const [r,t,c] of [[13.5,.022,'#17497a'],[19,.018,'#10335c'],[28,.025,'#0c2444'],[41,.03,'#081830'],[HALL.R-.5,.06,'#0e2c52']]) flatRing(inlay, r, t, glowMat(c,1), .012);
}
function flatRing(g, r, tube, mat, y){ const m = mesh(g, new THREE.TorusGeometry(r,tube,8,180), mat, 0,y,0); m.rotation.x = PI/2; return m; }

function buildDais(g){
  const d = new THREE.Group(); g.add(d); hallMirrorHide.push(d);
  const top = std({ color:'#050912', metalness:.9, roughness:.14, envMap:ENV_SPACE, envMapIntensity:.3 });
  const side = metal('#26344f', { roughness:.3, envMapIntensity:.8 });
  const cyan = glowMat('#1c9cc4', 1), blue = glowMat('#1a48b4', 1), faint = glowMat('#143a68', 1);
  const h = HALL.daisH, R = HALL.daisR;
  mesh(d, new THREE.CylinderGeometry(R+.45, R+.45, h*.5, 128), [side, top, side], 0, h*.25, 0);       // 한 단 계단
  mesh(d, new THREE.CylinderGeometry(R, R, h, 128), [side, top, side], 0, h/2, 0);
  flatRing(d, R+.45, .02, blue, h*.5+.008);
  flatRing(d, R-.05, .028, cyan, h+.01);
  flatRing(d, 7.4, .01, faint, h+.008);
  flatRing(d, 2.5, .014, blue, h+.01);
  flatRing(d, 2.2, .006, faint, h+.008);
}

function buildEntryWay(g){
  /* 내리막길: 전시장 좌표에서 만든다. 재질별로 합쳐서 한 번에 그린다 */
  const e = new THREE.Group(); g.add(e); hallMirrorHide.push(e);
  const deckM = phy({ color:'#0c1424', metalness:.85, roughness:.26, envMap:ENV_SPACE, envMapIntensity:.45, side:THREE.DoubleSide });
  const under = metal('#141d30', { roughness:.4, envMapIntensity:.5, side:THREE.DoubleSide });
  const cyan = glowMat('#1c9cc4', 1), rail = metal('#8ea4c8', { roughness:.16, envMapIntensity:1.1 }), post = metal('#33425f', { envMapIntensity:.8 });
  const glass = glassMat({ color:'#2a5a98', edge:'#a8d4ff', alpha:.035, rim:.24, shine:.45, side:THREE.DoubleSide });
  const step = glowMat('#14688a',1);
  const { rampTop:z1, rampFoot:z0 } = HALL, top = -HALL.y, W = RAMP_W/2;
  const yAt = z => top*(z - z0)/(z1 - z0);
  const B = new Batch();
  B.add(surf(1,24,(u,v) => { const z = lerp(z0,z1,v); return [lerp(W,-W,u), yAt(z)+.012, z]; }), deckM);
  B.add(surf(1,24,(u,v) => { const z = lerp(z0,z1,v); return [lerp(-W,W,u), Math.max(yAt(z)-.22,.002), z]; }), under);
  for (const s of [-1,1]){
    const line = (dy, r, mat) => { const pts = []; for (let i=0;i<=12;i++){ const z = lerp(z0,z1,i/12); pts.push(V3(s*W, yAt(z)+dy, z)); } B.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, r, 8, false), mat); };
    line(.04,.022,cyan); line(1.02,.03,rail);
    B.add(surf(1,24,(u,v) => { const z = lerp(z0,z1,v); return [s*W, yAt(z)+lerp(.05,1.0,u), z]; }), glass);
    B.add(surf(1,24,(u,v) => { const z = lerp(z0,z1,v); return [s*W, lerp(Math.max(yAt(z)-.22,.002), yAt(z)+.012, u), z]; }), under);
    for (let i=1;i<=12;i++){ const z = lerp(z0,z1,i/12.5); B.add(new THREE.CylinderGeometry(.014,.014,1.0,8), rail, s*W, yAt(z)+.52, z); }
    for (const z of [31,37,43,49]) B.add(new THREE.CylinderGeometry(.09,.13,Math.max(yAt(z)-.2,.1),16), post, s*(W-.35), yAt(z)/2-.1, z);
  }
  for (let i=1;i<16;i++){ const z = lerp(z0,z1,i/16); B.add(new THREE.BoxGeometry(RAMP_W*.62,.006,.035), step, 0, yAt(z)+.022, z, -Math.atan(top/(z1-z0))); }
  B.box(RAMP_W,.2,1.5, deckM, 0, top-.112, z1+.74);                  // 위쪽 발판
  B.flush(e);
}
/* 로비 오른쪽 입구에서 돔으로 이어지는 통로 (전체 좌표). 안으로 갈수록 어두워진다.
   near 는 돔 밖의 로비 쪽 세 칸, cap 은 전시장에서 뒤돌아 볼 때 통로 안을 어둠으로 막는 면 */
function buildCorridor(g){
  const near = new THREE.Group(); g.add(near);
  const z0 = -4.4, z1 = -15.4, N = 6, step = (z0-z1)/N;
  /* 칸마다: 벽 색, 반사 세기, 빛 줄의 밝기 */
  const tones = [['#8a97ad',.55,.95],['#55627c',.5,.7],['#37435c',.85,.5],['#222c41',.65,.34],['#141b2b',.5,.23],['#0b101b',.4,.16]];
  const B = new Batch();
  tones.forEach(([color,env,light],i) => {
    const mid = z0 - (i+.5)*step, own = i < 2 ? {} : { envMap:ENV_SPACE };
    const wall = std({ color, metalness:.75, roughness:.28, envMapIntensity:env*1.1, ...own });
    const floor = std({ color:new THREE.Color(color).multiplyScalar(.55), metalness:.8, roughness:.14, envMapIntensity:env*.75, ...own });
    const rib = metal(new THREE.Color(color).multiplyScalar(1.35), { roughness:.18, envMapIntensity:env*1.3 });
    const line = glowMat('#35d6e8', light);
    B.box(3.1,.1,step, floor, 5.45,-.052,mid);
    B.box(.14,3.95,step, wall, 3.83,1.92,mid); B.box(.14,3.95,step, wall, 7.13,1.92,mid);
    B.box(3.44,.14,step, wall, 5.45,3.96,mid);
    const z = z0 - i*step - .5;
    for (const x of [3.925,7.035]){ B.box(.05,3.85,.16, rib, x,1.92,z); B.box(.016,3.6,.028, line, x,1.92,z-.12); }
    B.box(3.1,.05,.16, rib, 5.48,3.87,z); B.box(2.9,.016,.028, line, 5.48,3.84,z-.12);
    for (const x of [4.12,6.84]) B.box(.025,.008,step-.15, line, x,.004,mid);
    B.flush(i < 3 ? near : g);
  });
  /* 돔 쪽 끝의 문틀 */
  const frame = metal('#2b3955', { roughness:.22 }), edge = glowMat('#1c9cc4', .9);
  B.box(.5,4.7,.3, frame, 3.62,1.95,z1); B.box(.5,4.7,.3, frame, 7.34,1.95,z1);
  B.box(4.22,.6,.3, frame, 5.48,4.2,z1);
  B.box(.025,3.9,.025, edge, 3.88,1.95,z1-.17); B.box(.025,3.9,.025, edge, 7.08,1.95,z1-.17); B.box(3.2,.025,.025, edge, 5.48,3.9,z1-.17);
  B.flush(g);
  const dark = basic({ color:'#02040a' }); dark.toneMapped = false;
  const cap = plane(g, 3.2,3.95, dark, 5.48,1.93,z1+.2, 0,PI,0); cap.visible = false;
  return { near, cap };
}
