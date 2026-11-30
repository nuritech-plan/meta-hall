'use strict';
/* 발표물의 배치와 상태: 낮은 원통 기둥 위에서 떠서 돌고, 고르면 가운데로 나와 커진다 */
const SPOTS = [-125,-75,-25,25,75,125];            // 입구 맞은편(0°)에서 잰 각도. 입구 쪽은 비워 둔다
const PILLAR = [.55,.72,.9,.9,.72,.55];           // 기둥 높이: 먼 것일수록 조금 높게
const PILLAR_TALL = [.36,1.22,1.5,1.5,1.22,.36];   // 세로 화면은 좁아서 앞뒤가 겹치지 않게 높이 차를 더 둔다
const BIG = 5.0, FLOAT = .74;
/* 아래에서 올려다봐도 모양이 보이도록 앞으로 기울이는 각도 */
const TILT = { riemann:.62, planet:.78, superconductor:.34 };
const Stage = {
  items:[], selected:-1, zoom:1, centerY:HALL.daisH + 3.45, group:null,
  build(g){
    this.group = g;
    const body = std({ color:'#e8eef6', roughness:.3, metalness:.2 }), cap = std({ color:'#14233b', roughness:.2, metalness:.7 });
    const cyan = glowMat('#35d6e8',1.15), blue = glowMat('#2f6bff',1.05);
    const beamTex = tex(canvas(64,256,(x,W,H)=>{ x.fillStyle = lin(x,0,0,0,H,['rgba(255,255,255,0)','rgba(255,255,255,.35)','rgba(255,255,255,1)']); x.fillRect(0,0,W,H); }));
    this.items = EXHIBIT_KEYS.map((key,i) => {
      const h = PILLAR[i], pillar = new THREE.Group(); g.add(pillar);
      const B = new Batch();
      B.add(new THREE.CylinderGeometry(.5,.58,h,48), body, 0,h/2,0);
      B.add(new THREE.CylinderGeometry(.44,.44,.03,48), cap, 0,h+.012,0);
      B.add(new THREE.TorusGeometry(.47,.016,8,64), cyan, 0,h+.025,0, PI/2);
      B.add(new THREE.TorusGeometry(.595,.012,8,64), blue, 0,.03,0, PI/2);
      B.add(new THREE.CircleGeometry(.2,32), cyan, 0,h+.03,0, -PI/2);
      B.flush(pillar);
      /* 기둥에서 발표물로 비추는 빛 */
      const beamMat = additive('#5fd8ff', .34, beamTex); beamMat.side = THREE.DoubleSide;
      mesh(pillar, new THREE.CylinderGeometry(.68,.4,.8,48,1,true), beamMat, 0,h+.43,0);
      const glow = additive('#7fe4ff', .5);
      plane(pillar, 1.3,1.3, glow, 0,h+.05,0, -PI/2);
      const name = label(pillar, .74,.2, (x,W,H)=>{ rrect(x,3,3,W-6,H-6,H*.22,'rgba(8,20,44,.92)'); text(x,EXHIBIT_NAMES[i],W/2,H/2,H*.46,'#eaf6ff',{w:500,max:W*.9}); }, 0,h*.6,.6, 0, 512);
      /* 발표물 */
      const item = new THREE.Group(); g.add(item);
      const tilt = new THREE.Group(); item.add(tilt);
      const spin = new THREE.Group(); tilt.add(spin);
      const anim = MODELS[key](spin);
      const hit = mesh(item, new THREE.SphereGeometry(.66,16,12), basic({})); hit.visible = false;
      hit.userData.act = 'exhibit'; hit.userData.index = i; hit.userData.zone = 1; clickables.push(hit);
      return { key, i, pillar, name, item, tilt, spin, anim, beamMat, glow, h, k:0, rx:0, ry:0, anchor:V3(), base:1 };
    });
    this.layout();
  },
  /* 화면 모양에 맞춘 배치: 세로 화면은 좁고 깊은 타원, 가로 화면은 넓은 원 */
  layout(){
    if (!this.items.length) return;
    const tall = innerWidth < innerHeight, ax = tall ? 2.55 : 5.2, az = tall ? 4.9 : 5.0, view = hallStop();
    this.items.forEach((o,i) => {
      const a = SPOTS[i]*DEG, x = Math.sin(a)*ax, z = -Math.cos(a)*az, y = HALL.daisH;
      const h = (tall ? PILLAR_TALL : PILLAR)[i], wide = tall ? .72 : 1;
      o.pillar.position.set(x, y, z); o.pillar.scale.set(wide, h/o.h, wide);
      o.pillar.rotation.y = Math.atan2(-x, view - z);
      o.base = tall ? .72 : 1; o.anchor.set(x, y + h + (tall ? .66 : FLOAT), z);
    });
  },
  select(i){
    if (i === this.selected || !this.items[i]) return;
    const o = this.items[i];
    if (this.selected < 0) this.zoom = 1;
    this.selected = i; this.zoom = 1; o.rx = 0;
    o.ry = Math.atan2(Math.sin(o.spin.rotation.y), Math.cos(o.spin.rotation.y));
    bus.emit('select', i);
  },
  clear(){ if (this.selected < 0) return; this.selected = -1; this.zoom = 1; bus.emit('select', -1); },
  rotate(dx, dy){ const o = this.items[this.selected]; if (!o) return; o.ry += dx; o.rx = clamp(o.rx + dy, -1.25, 1.25); o.hold = 2.5; },
  zoomBy(k){ if (this.selected >= 0) this.zoom = clamp(this.zoom*k, .5, 1.45); },
  /* 커진 정도 (0~1): 카메라와 화면 밀림에 쓴다 */
  get focus(){ return this.items.reduce((m,o) => Math.max(m, smooth(o.k)), 0); },
  update(dt, t){
    for (const o of this.items){
      const on = o.i === this.selected;
      o.k = clamp(o.k + (on ? 1 : -1)*dt/(REDUCED ? .001 : 1.35), 0, 1);
      const k = smooth(o.k), bob = REDUCED ? 0 : Math.sin(t*1.1 + o.i*1.7)*.045;
      o.item.position.set(lerp(o.anchor.x,0,k), lerp(o.anchor.y + bob, this.centerY + bob*.5, k) + Math.sin(k*PI)*.5, lerp(o.anchor.z,0,k));
      const fit = innerWidth < innerHeight ? (innerHeight < 720 ? .82 : .92) : innerHeight <= 520 ? .84 : 1;      // 작은 화면은 상단 버튼에 가리지 않게
      o.item.scale.setScalar(lerp(o.base, BIG*fit*(on ? this.zoom : 1), k));
      if (on){
        o.hold = Math.max((o.hold || 0) - dt, 0);
        if (!o.hold && !Input.drag && !REDUCED) o.ry += dt*(SWAY[o.key] ? 0 : .16);
        o.spin.rotation.y = o.ry; o.tilt.rotation.x = (TILT[o.key] || 0) + o.rx*k;
      } else {
        if (!REDUCED) o.spin.rotation.y = SWAY[o.key] ? Math.sin(t*.55)*.6 : t*.34 + o.i;
        o.tilt.rotation.x = (TILT[o.key] || 0) + o.rx*k;
        if (!o.k) o.rx = 0;
      }
      o.anim(REDUCED ? 0 : t);
      o.beamMat.opacity = .34*(1 - k*.8); o.glow.opacity = .5*(1 - k*.7);
    }
  }
};
/* 발표 중인 박사들: 기둥 옆에 서서 발표물을 가리키는 단순한 인물 */
function buildPresenters(g){
  const coat = std({ color:'#f1f5fa', roughness:.7 }), pants = std({ color:'#243553', roughness:.8 }), badge = glowMat('#35d6e8',1);
  const skins = ['#e8bd98','#a56f4e','#f0cdb0','#7d5139','#d9a37c','#c58e68'], hairs = ['#1b1512','#2a1b10','#8a6338','#111015','#5a5b62','#3a2418'];
  const suits = ['#243553','#4a2f55','#1f4a4a','#33415c','#523a2c','#27446e'];
  const people = EXHIBIT_KEYS.map((key,i) => {
    const p = new THREE.Group(); g.add(p);
    const side = SPOTS[i] < 0 ? -1 : 1, inner = std({ color:suits[i], roughness:.7 }), skin = std({ color:skins[i], roughness:.65 }), hair = std({ color:hairs[i], roughness:.8 });
    for (const s of [-1,1]){ limb(p, V3(s*.09,.86,0), V3(s*.1,.06,0), [.07,.06,.045], pants); ball(p,.06,pants, s*.1,.04,.04, .9,.65,1.6); }
    mesh(p, loft([[.62,.001],[.63,.19,.12],[.9,.17,.11],[1.12,.17,.11],[1.34,.21,.12],[1.45,.17,.1],[1.5,.06,.05],[1.51,.001]], 32), coat);
    mesh(p, new THREE.BoxGeometry(.09,.36,.01), inner, 0,1.24,.122);
    mesh(p, new THREE.BoxGeometry(.06,.045,.008), badge, .1,1.28,.126);
    limb(p, V3(0,1.48,0), V3(0,1.57,0), [.042,.04], skin);
    ball(p,.11,skin, 0,1.67,0, .92,1.08,.95);
    ball(p,.118,hair, 0,1.71,-.018, .98,.92,.98);
    if (i%2) ball(p,.07,hair, 0,1.62,-.09);
    /* side: 발표물 바깥쪽에 서므로, 발표물 쪽 팔을 들어 가리킨다 */
    const near = -side, far = side;
    limb(p, V3(near*.2,1.4,0), V3(near*.38,1.22,.08), [.055,.045], coat);
    limb(p, V3(near*.38,1.22,.08), V3(near*.6,1.34,.14), [.042,.03], coat);
    ball(p,.032,skin, near*.63,1.36,.15);
    limb(p, V3(far*.2,1.4,0), V3(far*.26,1.08,.02), [.055,.045], coat);
    limb(p, V3(far*.26,1.08,.02), V3(far*.24,.82,.08), [.042,.028], coat);
    ball(p,.032,skin, far*.24,.79,.09);
    mergeStatic(p);
    return { p, side, i };
  });
  const place = () => {
    const tall = innerWidth < innerHeight, view = hallStop();
    people.forEach(({ p, side, i }) => {
      const a = Stage.items[i].pillar.position;
      const x = a.x + side*(tall ? .86 : 1.05), z = a.z - (tall ? .05 : .3);
      p.position.set(x, HALL.daisH, z); p.scale.setScalar(tall ? .86 : .95);
      p.rotation.y = Math.atan2(-x, view - z)*.8;
    });
  };
  place(); return place;
}
let placePresenters = null;
function buildHall(){
  const hall = new THREE.Group(); scene.add(hall);
  buildCorridor(hall);
  const room = new THREE.Group(); room.position.set(HALL.x, HALL.y, HALL.z); room.rotation.y = HALL.yaw; hall.add(room);
  buildDome(room); buildDais(room); buildEntryWay(room);
  Stage.build(room);
  placePresenters = buildPresenters(room);
  tickers.push({ zone:1, fn:(dt) => { Stage.update(dt, clockT); if (hallSign) hallSign.opacity = 1 - .82*Stage.focus; } });
  reflectHidden.push(hall);                                  // 로비 바닥 반사에는 전시장을 그리지 않는다
  return hall;
}
