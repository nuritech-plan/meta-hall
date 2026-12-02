'use strict';
/* 발표물의 배치와 상태: 가는 금속 기둥 위에 떠서 돌고, 고르면 정가운데로 나와 커진다 */
const FLOAT = .86;
/* 입구 맞은편(0°)에서 잰 각도. 입구 쪽은 비워 두고, 개수가 늘수록 넓게 퍼진다 (6점이면 ±25, ±75, ±125°) */
const spots = (n, tall) => { const span = Math.min(n > 6 ? (tall ? 200 : 230) : 250, (n-1)*50); return Array.from({ length:n }, (_,i) => n < 2 ? 0 : -span/2 + i*span/(n-1)); };
/* 기둥 높이: 먼 것(cos 가 큰 것)일수록 조금 높게. 세로 화면은 좁아서 앞뒤가 겹치지 않게 높이 차를 더 둔다 */
const ramp = (pts, c) => { for (let i=1;i<pts.length;i++) if (c <= pts[i][0]) return lerp(pts[i-1][1], pts[i][1], clamp((c-pts[i-1][0])/(pts[i][0]-pts[i-1][0]),0,1)); return pts[pts.length-1][1]; };
const pillarHeight = (c, tall) => ramp(tall ? [[-.6,.36],[.26,1.22],[.9,1.5]] : [[-.6,.6],[.26,.8],[.9,.98]], c);
/* 아래에서 올려다봐도 모양이 보이도록 앞으로 기울이는 각도 */
const TILT = { riemann:.62, planet:.78, superconductor:.34, crystal:.2 };
const Stage = {
  items:[], selected:-1, zoom:1, centerY:HALL.daisH + 3.45, group:null,
  frac:{ w:.4, h:.6 },        // 크게 본 발표물이 화면에서 차지하는 비율 (설명선 배치에 쓴다)
  build(g){
    this.group = g;
    const pole = metal('#4a5f8a', { roughness:.15, envMapIntensity:1.5 }), foot = metal('#202d48', { roughness:.2, envMapIntensity:1.2 });
    const cyan = glowMat('#35d6e8',1.1), blue = glowMat('#2458d8',1);
    const beamTex = tex(canvas(64,256,(x,W,H)=>{ x.fillStyle = lin(x,0,0,0,H,['rgba(255,255,255,0)','rgba(255,255,255,.3)','rgba(255,255,255,1)']); x.fillRect(0,0,W,H); }));
    const list = CONTENT.exhibits, angles = spots(list.length);
    this.items = list.map((e,i) => {
      const key = e.model, h = pillarHeight(Math.cos(angles[i]*DEG), false), pillar = new THREE.Group(); g.add(pillar);
      /* 지름 13cm 남짓의 가는 기둥, 작은 받침과 빛이 나오는 머리 */
      const B = new Batch();
      B.add(new THREE.CylinderGeometry(.062,.068,h,32), pole, 0,h/2,0);
      B.add(new THREE.CylinderGeometry(.15,.185,.045,48), foot, 0,.022,0);
      B.add(new THREE.TorusGeometry(.172,.006,8,64), blue, 0,.044,0, PI/2);
      B.add(new THREE.CylinderGeometry(.1,.064,.07,32), foot, 0,h,0);
      B.add(new THREE.TorusGeometry(.096,.007,8,48), cyan, 0,h+.037,0, PI/2);
      B.add(new THREE.CircleGeometry(.064,32), cyan, 0,h+.037,0, -PI/2);
      B.add(new THREE.TorusGeometry(.067,.004,8,48), blue, 0,h*.72,0, PI/2);
      B.flush(pillar);
      /* 기둥에서 발표물로 비추는 빛 */
      const beamMat = additive('#4fc8ff', .22, beamTex); beamMat.side = THREE.DoubleSide; beamMat.forceSinglePass = true;
      mesh(pillar, new THREE.CylinderGeometry(.5,.075,.72,48,1,true), beamMat, 0,h+.4,0);
      const glow = additive('#7fe4ff', .4);
      plane(pillar, .55,.55, glow, 0,h+.055,0, -PI/2);
      const name = label(pillar, .6,.15, (x,W,H)=>{ rrect(x,4,4,W-8,H-8,H*.2,'rgba(3,9,20,.82)'); x.strokeStyle = e.color; x.globalAlpha = .8; x.lineWidth = 3; x.stroke(); x.globalAlpha = 1; text(x,e.name,W/2,H/2,H*.48,'#d4f1ff',{w:500,max:W*.9}); }, 0,.16,.25, 0, 512);
      name.renderOrder = 4;                        // 단상의 거울(1)보다 나중에 그려, 거울이 글자를 덮어 어둡게 하지 않게
      /* 발표물 */
      const item = new THREE.Group(); g.add(item);
      const tilt = new THREE.Group(); tilt.position.y = CENTER[key] || 0; item.add(tilt);
      const spin = new THREE.Group(); tilt.add(spin);
      const model = MODELS[key](spin, e);
      const hit = mesh(item, new THREE.SphereGeometry(.66,16,12), basic({})); hit.visible = false;
      hit.userData.act = 'exhibit'; hit.userData.index = i; hit.userData.zone = 1; clickables.push(hit);
      return { key, i, ang:angles[i], pillar, name, item, tilt, spin, anim:model.update, marks:model.marks, beamMat, glow, h, k:0, rx:0, ry:0, phase:0, hold:0, anchor:V3(), base:1 };
    });
    this.layout();
  },
  /* 화면 모양에 맞춘 배치: 세로 화면은 좁고 깊은 타원, 가로 화면은 넓은 원 */
  layout(){
    if (!this.items.length) return;
    const tall = innerWidth < innerHeight, n = this.items.length, crowd = clamp((n-6)/4, 0, 1), view = hallStop();
    const ax = (tall ? 2.55 : 4.85)*(tall ? 1 : lerp(1, 1.12, crowd)), az = tall ? 4.9 : 5.0, size = lerp(1, tall ? .75 : .8, crowd);      // 많아지면 조금 넓게, 조금 작게
    const angles = spots(n, tall);
    this.items.forEach((o,i) => {
      o.ang = angles[i]; const a = o.ang*DEG, c = Math.cos(a), x = Math.sin(a)*ax, z = -c*az, y = HALL.daisH;
      const h = pillarHeight(c, tall), wide = tall ? .8 : 1;
      o.pillar.position.set(x, y, z); o.pillar.scale.set(wide, h/o.h, wide);
      const far = tall ? 1.4 : lerp(1, 1.55, clamp((c + .57)/1.47, 0, 1));                 // 먼 이름표는 조금 크게
      o.name.scale.set(far, far*wide*o.h/h, 1); o.name.position.y = .16*far;         // 글자는 눌리지 않게
      o.pillar.rotation.y = Math.atan2(-x, view - z);
      o.base = (tall ? .76 : 1.1)*size; o.anchor.set(x, y + h + (tall ? .72 : FLOAT), z);
    });
  },
  select(i){
    if (i === this.selected || !this.items[i]) return;
    const o = this.items[i];
    this.selected = i; this.zoom = 1; o.rx = 0; o.phase = 0; o.hold = 0;
    o.ry = Math.atan2(Math.sin(o.spin.rotation.y), Math.cos(o.spin.rotation.y));
    bus.emit('select', i);
  },
  clear(){ if (this.selected < 0) return; this.selected = -1; this.zoom = 1; bus.emit('select', -1); },
  rotate(dx, dy){ const o = this.items[this.selected]; if (!o) return; o.ry += dx; o.rx = clamp(o.rx + dy, -1.25, 1.25); o.hold = 2.5; },
  zoomBy(k){ if (this.selected >= 0) this.zoom = clamp(this.zoom*k, .5, 1.45); },
  /* 커진 정도 (0~1): 카메라와 화면 밀림에 쓴다 */
  get focus(){ return this.items.reduce((m,o) => Math.max(m, smooth(o.k)), 0); },
  /* 크게 볼 때의 배율: 화면 정가운데에 두고, 오른쪽의 메뉴·설명창과 설명선 자리를 남긴다 */
  bigScale(){
    const dist = Math.hypot(hallStop(), this.centerY - HALL.daisH - EYE), a = innerWidth/innerHeight, tall = a < 1;
    const vh = 2*dist*Math.tan(hallFov*DEG/2), vw = vh*a;
    const span = Math.min(vh*(tall ? (innerHeight < 700 ? .298 : .4) : .6), vw*(tall ? .6 : a < 1.5 ? .33 : .38));
    this.frac.w = span/vw; this.frac.h = span/vh;
    return span/1.28;
  },
  update(dt, t){
    const big = this.bigScale(), focus = this.focus;
    for (const o of this.items){
      const on = o.i === this.selected;
      o.k = clamp(o.k + (on ? 1 : -1)*dt/(REDUCED ? .001 : 1.35), 0, 1);
      const k = smooth(o.k), bob = REDUCED ? 0 : Math.sin(t*1.1 + o.i*1.7)*.045*(1-k);
      o.item.position.set(lerp(o.anchor.x,0,k), lerp(o.anchor.y + bob, this.centerY, k) + Math.sin(k*PI)*.5, lerp(o.anchor.z,0,k));
      o.item.scale.setScalar(lerp(o.base*(1 - .5*focus*(1-k)), big*(on ? this.zoom : 1), k));         // 하나를 크게 볼 때 나머지는 작게 물러난다
      if (on){
        /* 커지는 동안 정면을 향하고, 그 뒤에는 천천히 좌우로 움직인다 (설명선이 가리키는 곳이 크게 벗어나지 않게) */
        o.hold = Math.max(o.hold - dt, 0);
        const free = !o.hold && !Input.drag;
        if (free && o.k < 1) o.ry -= o.ry*Math.min(dt*3.2, 1);
        if (free && !REDUCED) o.phase += dt;
        o.spin.rotation.y = o.ry + (REDUCED ? 0 : Math.sin(o.phase*.42)*.3);
      } else if (!REDUCED) o.spin.rotation.y = SWAY[o.key] ? Math.sin(t*.55 + o.i)*.6 : t*.34 + o.i;
      o.tilt.rotation.x = (TILT[o.key] || 0) + o.rx*k;
      if (!on && !o.k) o.rx = 0;
      o.anim(REDUCED ? 0 : t);
      o.beamMat.opacity = .22*(1 - k); o.glow.opacity = .4*(1 - k*.8);
    }
  }
};
function buildHall(){
  const hall = new THREE.Group(); scene.add(hall);
  const passage = new THREE.Group(); hall.add(passage); hallMirrorHide.push(passage);
  const corridor = buildCorridor(passage);
  const room = new THREE.Group(); room.position.set(HALL.x, HALL.y, HALL.z); room.rotation.y = HALL.yaw; hall.add(room);
  const deep = new THREE.Group(); room.add(deep);            // 단상과 발표물: 로비에서는 가려져 보이지 않는다 (app.js)
  buildDome(room); buildDais(deep); buildEntryWay(room);
  Stage.build(deep);
  tickers.push({ zone:1, fn:(dt) => { Stage.update(dt, clockT); if (hallSign) hallSign.opacity = .85*(1 - Stage.focus); corridor.cap.visible = STATE.zone >= .6; } });
  reflectHidden.push(hall);                                  // 로비 바닥 반사에는 전시장을 그리지 않는다
  return { hall, near:corridor.near, deep };
}
