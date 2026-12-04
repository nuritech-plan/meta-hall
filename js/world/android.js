'use strict';
/* 접수 안드로이드 "누리" */
/* 눈·코·입이 없는 매끈한 얼굴, 외형만 사람을 닮은 오리지널 디자인 */
const HEAD = [ // y, 반폭, 앞깊이, 뒤깊이  (머리 중심 기준, m)
  [-.103,.001,.036,.001],[-.097,.023,.055,.02],[-.086,.041,.066,.036],[-.07,.056,.0735,.054],[-.05,.067,.079,.071],
  [-.025,.0725,.0825,.088],[.005,.077,.0845,.096],[.035,.0785,.085,.0965],[.065,.073,.078,.088],[.09,.060,.062,.07],[.108,.036,.037,.042],[.116,.001,.002,.002]];
function headProfile(y){
  let i = 0; while (i < HEAD.length-2 && y > HEAD[i+1][0]) i++;
  const a = HEAD[Math.max(i-1,0)], b = HEAD[i], c = HEAD[i+1], d = HEAD[Math.min(i+2,HEAD.length-1)];
  const t = clamp((y-b[0])/(c[0]-b[0]),0,1);
  return [1,2,3].map(k => Math.max(catmull(a[k],b[k],c[k],d[k],t), .0005));
}
/* 머리 표면 위의 점. a=0 이 정면, k 는 겉껍질을 띄우는 배율 */
function headPoint(a, y, k=1){
  const [W,Df,Db] = headProfile(y), s = Math.sin(a), c = Math.cos(a), e = 2/2.25;
  return [ k*W*Math.sign(s)*Math.pow(Math.abs(s),e), .0085 + (y-.0085)*k, k*(c>0?Df:Db*(k>1?1.05:1))*Math.sign(c)*Math.pow(Math.abs(c),e) ];
}
/* 가슴 외장의 단면: [y, 반폭, 반깊이, z오프셋, 초타원 지수] */
const TORSO = [[1.112,.072,.054,0,2],[1.128,.102,.075,.002,2],[1.16,.127,.092,.006,2.2],[1.23,.148,.108,.012,2.2],[1.28,.158,.106,.01,2.3],[1.325,.168,.092,0,2.5],[1.36,.162,.076,-.006,2.5],[1.388,.122,.06,-.008,2.2],[1.408,.062,.048,-.008,2],[1.424,.04,.038,-.008,2]];
/* 높이 y, 각도 a 에서 가슴 외장 표면 위의 점 (off 만큼 띄움). loft 와 같은 보간을 쓴다 */
function torsoPoint(y, a, off=0){
  const n = TORSO.length-1;
  const at = v => { const f = Math.min(v*n, n-1e-6), i = Math.floor(f), t = f-i;
    return [0,1,2,3,4].map(k => catmull(TORSO[Math.max(i-1,0)][k], TORSO[i][k], TORSO[i+1][k], TORSO[Math.min(i+2,n)][k], t)); };
  let lo = 0, hi = 1; for (let i=0;i<22;i++){ const m = (lo+hi)/2; if (at(m)[0] < y) lo = m; else hi = m; }
  const r = at(lo), s = Math.sin(a), c = Math.cos(a), e = 2/r[4];
  return [ (r[1]+off)*Math.sign(s)*Math.pow(Math.abs(s),e), y, r[3] + (r[2]+off)*Math.sign(c)*Math.pow(Math.abs(c),e) ];
}
function seam(parent, fn, n, radius, mat){
  const pts = []; for (let i=0;i<=n;i++){ const p = fn(i/n); pts.push(V3(p[0],p[1],p[2])); }
  return mesh(parent, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n*2, radius, 8, false), mat);
}

function buildAndroid(){
  const root = new THREE.Group();
  const shell = phy({ color:'#eef3f8', roughness:.2, metalness:.2, clearcoat:1, clearcoatRoughness:.08 });
  const face  = phy({ color:'#f3f7fb', roughness:.13, metalness:.14, clearcoat:1, clearcoatRoughness:.05, iridescence:.22, iridescenceIOR:1.35 });
  const navy  = phy({ color:'#1a4fd6', roughness:.22, metalness:.45, clearcoat:1, clearcoatRoughness:.08 });
  const gold  = std({ color:'#d3dde8', metalness:1, roughness:.26 });
  const dark  = std({ color:'#1c2738', metalness:.75, roughness:.34 });
  const light = glowMat('#35d6e8', 1.35);
  const visor = phy({ color:'#0a1424', roughness:.06, metalness:.6, clearcoat:1 });
  const ring = (parent, y, w, d, t, mat, z=0) => { const m = mesh(parent, new THREE.TorusGeometry(w,t,10,56), mat, 0,y,z); m.rotation.x = PI/2; m.scale.set(1, d/w, 1); return m; };

  /* 하반신: 무릎까지 이어지는 네이비 외장과 다리 */
  mesh(root, loft([[.54,.09,.07],[.56,.095,.074],[.66,.103,.081],[.78,.122,.093,0,2.2],[.87,.138,.101,0,2.3],[.93,.13,.094],[.985,.094,.071]]), navy);
  mesh(root, new THREE.CylinderGeometry(.093,.093,.004,56), dark, 0,.983,0).scale.set(1,1,.755);   // 골반 윗면 마감
  ring(root, .985, .095, .072, .004, gold); ring(root, .552, .095, .075, .003, gold);
  seam(root, t => [0, lerp(.56,.975,t), (t => t < .58 ? lerp(.0755,.1015,t/.58) : t < .78 ? lerp(.1015,.0955,(t-.58)/.2) : lerp(.0955,.0735,(t-.78)/.22))(t) + .0006], 20, .0009, gold);
  for (const s of [-1,1]){
    ball(root, .033, dark, s*.052,.505,.004);
    limb(root, V3(s*.054,.485,.004), V3(s*.048,.09,0), [.034,.042,.021], shell);
    ball(root, .025, dark, s*.048,.075,0);
    ball(root, .04, navy, s*.048,.035,.03, .9,.7,1.7);
  }
  /* 상반신: 허리 관절을 축으로 숙인다 */
  const waist = new THREE.Group(); waist.position.y = 1.0; root.add(waist);
  const up = new THREE.Group(); up.position.y = -1.0; waist.add(up);
  /* 드러난 허리 관절 */
  mesh(up, loft([[.975,.08,.06],[1.015,.062,.048],[1.075,.06,.046],[1.12,.07,.052]]), dark);
  ring(up, 1.012, .066, .051, .006, dark); ring(up, 1.042, .064, .05, .0065, dark); ring(up, 1.074, .064, .05, .006, dark);
  ring(up, 1.027, .062, .048, .0016, light);
  /* 가슴 외장 */
  mesh(up, loft(TORSO, 72, 8), navy);
  ring(up, 1.114, .074, .056, .0035, gold);
  const vee = y => .08 + .46*smooth((y-1.17)/.2);   // 가슴 중앙의 좁은 패널 반각
  mesh(up, surf(32, 40, (u,v) => { const y = lerp(1.17,1.368,v); return torsoPoint(y, (u-.5)*2*vee(y), .0024); }), shell);
  seam(up, t => torsoPoint(1.368, (t-.5)*2*vee(1.368), .0034), 28, .0017, gold);
  seam(up, t => torsoPoint(1.17, (t-.5)*2*vee(1.17), .0034), 6, .0017, gold);
  for (const s of [-1,1]){
    seam(up, t => { const y = lerp(1.17,1.368,t); return torsoPoint(y, s*vee(y), .0034); }, 40, .0017, gold);
    seam(up, t => torsoPoint(lerp(1.128,1.34,t), s*lerp(.5,1.3,t*t), .0014), 28, .0011, gold);
  }
  seam(up, t => torsoPoint(lerp(1.215,1.33,t), 0, .004), 16, .0019, light);
  const badge = canvas(512,170,x=>{ rrect(x,4,4,504,162,26,lin(x,0,0,0,170,['#ffffff','#cfdbe8','#f2f7fc'])); text(x,'NURI',256,62,66,'#0f348f',{f:F_EN,w:600,sp:12}); text(x,'전시 안내',256,126,36,'#33496b',{w:500}); });
  const bp = torsoPoint(1.262, .72, .006);
  plane(up, .058,.0193, std({ map:tex(badge), metalness:.45, roughness:.32 }), bp[0],bp[1],bp[2], 0,.55,0).renderOrder = 1;

  /* 목: 관절이 보이는 기계식 목 */
  ring(up, 1.425, .041, .039, .006, shell, -.008);
  const neck = new THREE.Group(); neck.position.set(0,.425,-.008); waist.add(neck);
  mesh(neck, loft([[-.02,.03,.029],[.015,.025,.025],[.055,.025,.025],[.085,.031,.031]], 40), dark);
  for (const y of [.012,.032,.052]) ring(neck, y, .0268, .0268, .0028, gold);

  /* 머리: 이목구비 없는 얼굴 + 뒤를 감싸는 네이비 셸 */
  const head = new THREE.Group(); head.position.set(0,.152,.008); neck.add(head);
  mesh(head, surf(80, 72, (u,v) => headPoint((u-.5)*TAU, .0085 - .111*Math.cos(v*PI)*(Math.cos(v*PI) > 0 ? 1.005 : .968)), true), face);
  const K = 1.05, open = y => y >= .088 ? 0 : 1.28*Math.sqrt(Math.max(1 - Math.pow((y+.008)/.096,2), 0));
  mesh(head, surf(72, 52, (u,v) => {
    const low = lerp(-.042, -.074, Math.sin(u*PI)), y = lerp(low, .116, v), A = open(y);
    return headPoint(A + u*(TAU - 2*A), y, K);
  }), navy);
  seam(head, t => { const s = t < .5 ? 1 : -1, q = 1 - Math.abs(t*2-1), y = lerp(-.042, .088, Math.sin(q*PI/2)); return headPoint(s*open(y), y, K+.004); }, 72, .0018, gold);
  seam(head, t => { const y = lerp(-.042,-.074,Math.sin(t*PI)), A = open(y); return headPoint(A + t*(TAU-2*A), y, K+.003); }, 72, .0017, gold);
  for (const s of [-1,1]){
    const x = headPoint(s*PI/2, -.006, K)[0];
    mesh(head, new THREE.CylinderGeometry(.019,.019,.007,36), gold, x+s*.001,-.006,-.004).rotation.z = PI/2;
    mesh(head, new THREE.CylinderGeometry(.0135,.0135,.009,36), navy, x+s*.003,-.006,-.004).rotation.z = PI/2;
    ball(head, .0032, light, x+s*.008,-.006,-.004, .5,1,1);
  }

  /* 눈 자리를 가로지르는 짙은 바이저와 빛 줄, 머리 위에 뜬 고리 */
  const band = (y0,y1,A,k,mat) => mesh(head, surf(56, 6, (u,v) => headPoint((u-.5)*2*A, lerp(y0,y1,v), k)), mat);
  band(-.024,.026, 1.12, 1.018, visor);
  seam(head, t => headPoint((t-.5)*1.7, .001, 1.03), 48, .0016, light);
  mesh(head, new THREE.TorusGeometry(.07,.0028,10,64), light, 0,.155,-.004).rotation.x = PI/2;

  /* 팔과 손: 두 손을 앞에 모은 응대 자세 */
  const hand = (wrist, dir, s) => {
    const g = new THREE.Group(); g.position.copy(wrist); up.add(g);
    const ya = dir.clone().normalize(), za = V3(s*.12,.45,1); za.sub(ya.clone().multiplyScalar(za.dot(ya))).normalize();
    const xa = ya.clone().cross(za);
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xa,ya,za));
    ball(g, .024, shell, 0,.029,0, .98,1.34,.48);
    [-.0165,-.0055,.0055,.0165].forEach((fx,i)=>{
      const len = [.9,1.05,1.0,.82][i];
      const p0 = V3(fx,.052,0), p1 = V3(fx*1.04,.052+.025*len,-.001), p2 = V3(fx*1.06,.052+.043*len,-.007), p3 = V3(fx*1.07,.052+.056*len,-.015);
      limb(g,p0,p1,[.0057,.0052],shell); ball(g,.0046,dark,p1.x,p1.y,p1.z);
      limb(g,p1,p2,[.005,.0045],shell); ball(g,.0039,dark,p2.x,p2.y,p2.z);
      limb(g,p2,p3,[.0043,.0033],shell);
    });
    const tx = -Math.sign(xa.y || 1) * -.019;
    limb(g, V3(tx*.9,.016,-.004), V3(tx*1.45,.043,-.012), [.0085,.0062], shell);
    limb(g, V3(tx*1.45,.043,-.012), V3(tx*1.5,.064,-.018), [.006,.0042], shell);
    mesh(g, new THREE.TorusGeometry(.017,.0028,10,32), gold, 0,.001,0).rotation.x = PI/2;
  };
  for (const s of [-1,1]){
    const sh = V3(s*.18,1.335,-.008), el = V3(s*.208,1.12,.012), wr = V3(s*.07, s>0?1.032:1.012, s>0?.15:.137);
    ball(up, .034, dark, s*.162,1.33,-.008);
    ball(up, .042, shell, sh.x+s*.002,sh.y,sh.z, .92,1.12,.96);
    ring(up, sh.y-.032, .0335, .0335, .0022, gold, sh.z).position.x = sh.x;
    limb(up, V3(sh.x,1.3,sh.z), V3(el.x,1.15,el.z), [.032,.031,.025], navy);
    ball(up, .027, dark, el.x,el.y,el.z);
    ball(up, .0095, gold, el.x + s*.024, el.y, el.z);
    const dir = wr.clone().sub(el).normalize();
    limb(up, el.clone().addScaledVector(dir,.032), wr.clone().addScaledVector(dir,-.006), [.027,.032,.024,.0155], shell);
    hand(wr, V3(-s*.93,-.26,.12), s);
  }
  /* 최적화: 관절 단위로 부품을 합쳐 그리기 횟수를 줄이고, 누르기 판정은 보이지 않는 원통 하나로 한다 */
  mergeStatic(head); mergeStatic(neck, [head]); mergeStatic(waist, [neck]); mergeStatic(root, [waist]);
  const hit = mesh(root, new THREE.CylinderGeometry(.24,.21,.86,16), basic({}), 0,1.28,.02);
  hit.visible = false; hit.userData.act = 'greet'; clickables.push(hit);

  /* 동작: 호흡, 시선(고개), 인사, 인사할 때 밝아지는 빛 */
  const A = { root, head, bowT:-1, lookX:0, lookY:0,
    get bowing(){ return this.bowT >= 0; },
    bow(){ if (this.bowT < 0) this.bowT = 0; },
    update(dt, t, mx, my){
      let b = 0;
      if (this.bowT >= 0){
        this.bowT += dt; const k = this.bowT;
        b = k < .95 ? smoother(k/.95) : k < 1.65 ? 1 : 1 - smoother((k-1.65)/1.15);
        if (k > 2.8) this.bowT = -1;
      }
      waist.rotation.x = b*.27 + Math.sin(t*1.5)*.004;
      waist.scale.y = 1 + Math.sin(t*1.5)*.0025;
      this.lookX += (mx - this.lookX)*Math.min(dt*3,1); this.lookY += (my - this.lookY)*Math.min(dt*3,1);
      neck.rotation.x = b*.17 + this.lookY*.06*(1-b);
      neck.rotation.y = this.lookX*.24*(1-b);
      head.rotation.z = -.04 + Math.sin(t*.42)*.014;
      light.color.set('#35d6e8').multiplyScalar(1.2 + .25*Math.sin(t*1.8) + b*.9);
    } };
  return A;
}
