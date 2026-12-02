'use strict';
/* 발표물 모형. 각 함수는 반지름 0.6 안팎의 모형을 group 에 만들고 { update(t), marks } 를 돌려준다.
   두 번째 인자 e 는 그 발표물의 등록 내용(사진 액자가 사진을 쓴다).
   marks: 설명선이 시작하는 점들. 개수는 content/schema.js 의 MODEL_INFO 와 같고, 순서는 callouts 와 같다 */
/* 스스로 은은하게 빛나는 금속: 어두운 전시장에서도 색이 살아 있게 */
const gem = (color, glow=.22, o={}) => metal(color, { roughness:.18, emissive:new THREE.Color(color), emissiveIntensity:glow, envMapIntensity:1.8, ...o });
function bond(B, a, b, r, mat){
  const d = b.clone().sub(a), L = d.length(), mid = a.clone().add(b).multiplyScalar(.5);
  B.addMatrix(new THREE.CylinderGeometry(r,r,L,8), mat, new THREE.Matrix4().compose(mid, new THREE.Quaternion().setFromUnitVectors(V3(0,1,0), d.normalize()), V3(1,1,1)));
}
/* 설명선이 붙는 자리 */
function mark(parent, x=0, y=0, z=0){ const o = new THREE.Group(); o.position.set(x,y,z); parent.add(o); return o; }
/* 줄무늬 행성의 겉면 */
function planetTex(base, stripes, n){
  return tex(canvas(256,128,(x,W,H)=>{
    x.fillStyle = base; x.fillRect(0,0,W,H);
    for (let i=0;i<n;i++){ x.globalAlpha = rnd(.25,.8); x.fillStyle = stripes[i%stripes.length]; x.fillRect(0, rnd(H), W, rnd(2,13)); }
    for (let i=0;i<60;i++){ x.globalAlpha = rnd(.12,.45); x.fillStyle = stripes[i%stripes.length]; x.beginPath(); x.ellipse(rnd(W), rnd(H), rnd(3,16), rnd(2,6), 0, 0, TAU); x.fill(); }
    x.globalAlpha = 1;
  }));
}
const MODELS = {
  /* 리만 가설: 임계선 위의 영점에서 가라앉는 무지갯빛 금속 물결 */
  riemann(g){
    const zeros = [14.13,21.02,25.01,30.42,32.94,37.59], NX = 70, NZ = 28, t0 = 11, t1 = 41;
    const tx = t => lerp(-.62,.62,(t-t0)/(t1-t0));
    const height = (u,v,time) => {
      const t = lerp(t0,t1,u), s = v - .5;
      let d = 9; for (const z of zeros) d = Math.min(d, Math.abs(t-z));
      return .24*Math.tanh(Math.hypot(s*3.4, d/1.25)) - .1 + .055*Math.sin(t*.85 - time*1.7)*Math.sin(s*5 + time*.8);
    };
    const geo = surf(NX, NZ, (u,v) => [lerp(-.62,.62,u), height(u,v,0), lerp(-.36,.36,v)]);
    const colors = [], a = new THREE.Color('#2a1a9c'), b = new THREE.Color('#2fd6ff'), top = new THREE.Color('#f0c8ff');
    for (let j=0;j<=NZ;j++) for (let i=0;i<=NX;i++){ const k = clamp((height(i/NX,j/NZ,0)+.12)/.32,0,1), c = a.clone().lerp(b, smooth(k*1.4)).lerp(top, smooth((k-.72)/.28)*.7); colors.push(c.r,c.g,c.b); }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors,3));
    mesh(g, geo, phy({ vertexColors:true, metalness:.82, roughness:.15, clearcoat:1, clearcoatRoughness:.06, iridescence:.85, iridescenceIOR:1.7, iridescenceThicknessRange:[180,520],
      envMap:ENV_SPACE, envMapIntensity:2.0, emissive:new THREE.Color('#10389a'), emissiveIntensity:.42, side:THREE.DoubleSide }));
    const wire = basic({ color:'#bfefff', wireframe:true, transparent:true, opacity:.1, depthWrite:false }); wire.toneMapped = false;
    mesh(g, geo, wire);
    const gold = gem('#ffc64a', .55);
    mesh(g, new THREE.CylinderGeometry(.0085,.0085,1.34,12), gold, 0,-.085,0).rotation.z = PI/2;
    for (const s of [-1,1]) ball(g, .022, gold, s*.675, -.085, 0);
    const dots = zeros.map(z => { const d = ball(g, .031, gem('#ffe9a0', .85), tx(z), -.085, 0); halo(d, .075, '#ffc450', .5); return d; });
    const crest = mark(g, tx(17.6), 0, -.3);
    const marks = [crest, mark(g, tx(zeros[0]), -.085, 0), mark(g, .675, -.085, 0), mark(g, tx((zeros[3]+zeros[4])/2), -.085, 0)];
    const p = geo.attributes.position, cu = (17.6-t0)/(t1-t0), cv = (-.3+.36)/.72;
    return { marks, update(time){
      for (let j=0;j<=NZ;j++) for (let i=0;i<=NX;i++) p.setY(j*(NX+1)+i, height(i/NX,j/NZ,time));
      p.needsUpdate = true; geo.computeVertexNormals();
      crest.position.y = height(cu,cv,time);
      dots.forEach((d,i) => d.scale.setScalar(1 + .3*Math.max(0, Math.sin(time*2.2 - i*.8))));
    } };
  },
  /* 새로 조합한 DNA: 금속 세 가닥 나선과 유리 마디 */
  dna(g){
    const colors = ['#35d6e8','#ff6fae','#a8ee4a'];
    const strands = colors.map(c => gem(c,.2)), beads = colors.map(c => glassMat({ color:c, edge:'#ffffff', alpha:.28, rim:.6, shine:1 }));
    const cores = colors.map(c => glowMat(c,1.1)), silver = metal('#dbe8fa', { roughness:.12, emissive:new THREE.Color('#33465f'), emissiveIntensity:.5 });
    const at = (t,k) => { const a = t*TAU*1.7 + k*TAU/3, r = .25 + .04*Math.sin(t*PI*3); return V3(Math.cos(a)*r, lerp(-.62,.62,t), Math.sin(a)*r); };
    const B = new Batch(), G = new Batch();
    strands.forEach((m,k) => {
      const pts = []; for (let i=0;i<=60;i++) pts.push(at(i/60,k));
      B.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 200, .022, 12, false), m);
      for (let i=0;i<=16;i++){ const p = at(i/16,k); B.add(new THREE.SphereGeometry(.019,10,8), cores[k], p.x,p.y,p.z); G.add(new THREE.SphereGeometry(.048,18,14), beads[k], p.x,p.y,p.z); }
    });
    for (let i=0;i<=16;i++){ const c = V3(0, lerp(-.62,.62,i/16), 0); for (let k=0;k<3;k++) bond(B, at(i/16,k), c, .0075, silver); B.add(new THREE.SphereGeometry(.026,16,12), silver, c.x,c.y,c.z); }
    B.flush(g); G.flush(g);
    const on = (t,k) => { const p = at(t,k); return mark(g, p.x,p.y,p.z); };
    return { marks:[on(.882,0), on(.98,1), on(.49,2), mark(g, 0, lerp(-.62,.62,2/16), 0)], update(){} };
  },
  /* 새 원소: 금속 원자핵과 전자 궤도, 둘레의 유리 껍질 */
  element(g){
    const proton = gem('#ff2f58',.26), neutron = gem('#3f78ff',.24), N = 58, B = new Batch(), ng = new THREE.SphereGeometry(.058,20,14);
    for (let i=0;i<N;i++){
      const y = 1 - 2*(i+.5)/N, r = Math.sqrt(1-y*y), a = i*2.39996, k = .19*Math.cbrt(((i*7)%N+4)/(N+3));
      B.add(ng, i%2 ? proton : neutron, Math.cos(a)*r*k, y*k, Math.sin(a)*r*k);
    }
    B.flush(g);
    halo(g, .34, '#7a5cff', .22);
    const orbit = gem('#8fe8ff',.7,{ roughness:.1 }), e = glowMat('#ffffff',1.4);
    const shells = [[.33,.1,.1],[.45,-.9,.5],[.57,1.15,-.45],[.62,.15,1.2]].map(([r,rx,rz],n) => {
      const s = new THREE.Group(); s.rotation.set(PI/2+rx, 0, rz); g.add(s);
      mesh(s, new THREE.TorusGeometry(r,.0052,10,128), orbit);
      const els = Array.from({ length:n+1 }, () => { const m = ball(s, .022, e, r,0,0); halo(m, .062, '#6fe6ff', .6); return m; });
      return { s, r, els, v:1.9 - n*.3 };
    });
    mesh(g, new THREE.SphereGeometry(.67,48,32), glassMat({ color:'#3a6ad0', edge:'#a8e4ff', alpha:0, rim:.34, shine:.4 })).renderOrder = 3;
    const on = (n, th) => mark(shells[n].s, Math.cos(th)*shells[n].r, Math.sin(th)*shells[n].r, 0);
    return { marks:[mark(g, .02,-.1,.17), on(2,-.42), on(0,2.52)],
      update(time){ shells.forEach(s => s.els.forEach((m,i) => { const a = time*s.v + i*TAU/s.els.length; m.position.set(Math.cos(a)*s.r, Math.sin(a)*s.r, 0); })); } };
  },
  /* 새로 찾은 태양계 행성의 위치 */
  planet(g){
    const S = new THREE.Group(); S.scale.setScalar(.88); g.add(S);
    const sunM = basic({ map:planetTex('#ffb229', ['#fff0a8','#ff7a1c','#ffd24a'], 26) }); sunM.toneMapped = false;
    ball(S, .095, sunM, 0,0,0); halo(S, .15, '#ffb030', .75); halo(S, .25, '#ff7a20', .3);
    const line = glowMat('#34558c',1), orbits = new Batch();
    const list = [[.15,.016,['#8d8079','#c9bcb0','#5d544f'],1.6],[.2,.023,['#e8c27a','#fff0c4','#b8863c'],1.2],[.25,.025,['#2f7dff','#e8f4ff','#2f9a5c'],1.0],[.3,.02,['#d8603a','#f09a68','#8c3620'],.8],
      [.37,.052,['#caa278','#f4e4cc','#96663c'],.45],[.43,.043,['#d8c488','#f8eec0','#a08c50'],.34],[.49,.032,['#6fd0dc','#c4f4f8','#3a94ac'],.24],[.55,.031,['#3a5ce0','#8fb4ff','#243a98'],.19]];
    const planets = list.map(([r,size,c,v],i) => {
      orbits.add(new THREE.TorusGeometry(r,.0022,6,160), line, 0,0,0, PI/2);
      const t = planetTex(c[0], [c[1],c[2]], 18);
      const p = ball(S, size, std({ map:t, emissive:new THREE.Color('#ffffff'), emissiveMap:t, emissiveIntensity:.45, roughness:.35, metalness:.35, envMap:ENV_SPACE }), r,0,0);
      if (i === 5) mesh(p, new THREE.TorusGeometry(size*1.7,.007,6,64), gem('#e6d39a',.5)).rotation.x = PI/2 - .35;
      return { p, r, v, a:i*2.1 };
    });
    orbits.flush(S);
    /* 새 행성: 기울어진 먼 궤도 */
    const O = new THREE.Group(); O.rotation.set(.28,0,.2); S.add(O);
    mesh(O, new THREE.TorusGeometry(.68,.0045,8,180), glowMat('#2fe0b8',1)).rotation.x = PI/2;
    const nova = ball(O, .026, glowMat('#b8fff0',1.3), .68,0,0);
    mesh(nova, new THREE.SphereGeometry(.052,24,16), glassMat({ color:'#10c89c', edge:'#d8fff4', alpha:.4, rim:.6, shine:1.2 }));
    const ringN = mesh(nova, new THREE.TorusGeometry(.088,.0045,8,64), glowMat('#c8fff0',1.2));
    const orbitAt = (r, deg) => [Math.cos(deg*DEG)*r, 0, Math.sin(deg*DEG)*r];
    return { marks:[mark(S, 0,.05,.08), mark(S, ...orbitAt(.55,160)), mark(nova), mark(O, ...orbitAt(.68,-105))],
      update(time){
        planets.forEach(o => { const a = o.a + time*o.v*.5; o.p.position.set(Math.cos(a)*o.r, 0, Math.sin(a)*o.r); o.p.rotation.y = time*.6; });
        const a = .55 + Math.sin(time*.12)*.35; nova.position.set(Math.cos(a)*.68, 0, Math.sin(a)*.68);
        ringN.scale.setScalar(1 + .35*(.5+.5*Math.sin(time*3))); ringN.rotation.y = time;
      } };
  },
  /* 상온 초전도체: 구리와 유리 원자의 결정 위에 떠오른 거울 자석과 자기력선 */
  superconductor(g){
    const copper = gem('#ff8c42',.2,{ roughness:.16 }), ox = glassMat({ color:'#18a8ff', edge:'#d8f6ff', alpha:.45, rim:.55, shine:1.1 }), core = glowMat('#7fe4ff',1.1);
    const link = metal('#a8bcdc', { roughness:.2, emissive:new THREE.Color('#22324e'), emissiveIntensity:.6 }), B = new Batch(), G = new Batch();
    const P = (i,j,k) => V3((i-2)*.2, -.42 + k*.15, (j-2)*.2);
    for (let i=0;i<5;i++) for (let j=0;j<5;j++) for (let k=0;k<3;k++){
      const p = P(i,j,k);
      if ((i+j+k)%2){ B.add(new THREE.SphereGeometry(.014,8,6), core, p.x,p.y,p.z); G.add(new THREE.SphereGeometry(.039,18,14), ox, p.x,p.y,p.z); }
      else B.add(new THREE.SphereGeometry(.051,22,16), copper, p.x,p.y,p.z);
      if (i<4) bond(B,p,P(i+1,j,k),.0065,link); if (j<4) bond(B,p,P(i,j+1,k),.0065,link); if (k<2) bond(B,p,P(i,j,k+1),.0065,link);
    }
    B.flush(g); G.flush(g);
    const mist = plane(g, .8,.8, additive('#59b8ff',.28), 0,-.02,0, -PI/2);
    const magnet = new THREE.Group(); g.add(magnet);                  // 위아래로 뜨는 부분
    const rotor = new THREE.Group(); magnet.add(rotor);               // 도는 부분
    const mirror = metal('#eef4ff', { roughness:.05, envMapIntensity:2.2, emissive:new THREE.Color('#26344e'), emissiveIntensity:.5 });
    mesh(rotor, new THREE.CylinderGeometry(.235,.235,.075,64), mirror);
    mesh(rotor, new THREE.TorusGeometry(.237,.014,12,80), metal('#8c9cc0', { roughness:.12 })).rotation.x = PI/2;
    mesh(rotor, new THREE.TorusGeometry(.2,.005,8,64), glowMat('#ff4d8a',1.15), 0,.039,0).rotation.x = PI/2;
    mesh(rotor, new THREE.CylinderGeometry(.07,.07,.02,32), gem('#ff4d8a',.35), 0,.043,0);
    const field = glowMat('#b478ff',.95), F = new Batch();
    for (let n=0;n<10;n++){
      const a = n/10*TAU, out = (r,y) => V3(Math.cos(a)*r, y, Math.sin(a)*r);
      const c = new THREE.CatmullRomCurve3([out(.12,.045), out(.2,.22), out(.46,.2), out(.55,-.02), out(.45,-.09)]);
      F.add(new THREE.TubeGeometry(c, 48, .0036, 6, false), field);
    }
    F.flush(rotor);
    return { marks:[mark(magnet, .1,.045,.17), mark(magnet, -.46,.2,0), mark(g, ...P(0,4,0).toArray()), mark(g, ...P(4,4,1).toArray())],
      update(time){ magnet.position.y = .22 + .055*Math.sin(time*1.4); rotor.rotation.y = -time*.8; mist.material.opacity = .24 + .08*Math.sin(time*1.4); } };
  },
  /* 사진 액자: 등록한 사진을 금속 틀에 담아 띄운다 (사진이 없으면 안내 그림) */
  photo(g, e){
    const W = .98, H = .74, c = canvas(800,600,(x,w,h) => {
      x.fillStyle = lin(x,0,0,w,h,['#16264a','#0b1630']); x.fillRect(0,0,w,h);
      text(x,'사진을 올려 주세요',w/2,h/2,h*.09,'#9bb6e0');
    });
    const t = tex(c); useImage(e && e.image, c, t); preloadTextures.push(t);
    const frame = gem('#9fb4d8', .18, { roughness:.12 });
    mesh(g, roundedSlab(W+.1, H+.1, .05, .035, .01), frame);
    const face = basic({ map:t, color:'#f2f6ff' }); face.toneMapped = false;
    plane(g, W, H, face, 0,0,.0275);
    const back = basic({ map:t, color:'#8a96ae' }); back.toneMapped = false;
    plane(g, W, H, back, 0,0,-.0275, 0,PI,0);
    const edge = glowMat('#6fe0ff', .9);
    for (const y of [H/2+.058, -H/2-.058]) mesh(g, new THREE.BoxGeometry(W+.12,.008,.012), edge, 0,y,.0);
    return { marks:[mark(g, -W/2,H/2,.04), mark(g, W/2,H/2,.04), mark(g, 0,-H/2,.04)], update(){} };
  },
  /* 빛나는 수정: 안에서 빛나는 심과 그 둘레를 도는 고리 */
  crystal(g){
    const geo = new THREE.OctahedronGeometry(.4,0); geo.scale(.82,1.3,.82);
    mesh(g, geo, glassMat({ color:'#5ad0ff', edge:'#e8fbff', alpha:.5, rim:.8, shine:1.4, side:THREE.DoubleSide }));
    const inner = new THREE.OctahedronGeometry(.2,0); inner.scale(.82,1.3,.82);
    const core = mesh(g, inner, gem('#8f7bff', .9));
    halo(core, .34, '#7a8cff', .5);
    const ring = new THREE.Group(); ring.rotation.x = PI/2 - .4; g.add(ring);
    mesh(ring, new THREE.TorusGeometry(.52,.006,8,96), gem('#bff4ff', .7));
    const sparks = [0,1,2].map(n => { const b = ball(ring, .026, glowMat('#ffffff',1.3), .52,0,0); halo(b, .07, '#6fe6ff', .6); return { b, n }; });
    return { marks:[mark(g, 0,.52,0), mark(g, .27,0,.12), mark(ring, .52,0,0)],
      update(time){ core.rotation.y = time*.9; ring.rotation.z = time*.35; sparks.forEach(s => { const a = time*1.1 + s.n*TAU/3; s.b.position.set(Math.cos(a)*.52, Math.sin(a)*.52, 0); }); } };
  },
  /* 금속 매듭: 무지갯빛 금속의 (2,3) 매듭과 가운데의 빛 */
  knot(g){
    const R = .3, K = u => { const q = 1.5*u, k = (2 + Math.cos(q))*.5*R; return [Math.cos(u)*k, Math.sin(u)*k, Math.sin(q)*.5*R]; };
    mesh(g, new THREE.TorusKnotGeometry(R*1.0, .085, 200, 18, 2, 3), metal('#8fb4ff', { roughness:.14, iridescence:1, iridescenceIOR:1.7, iridescenceThicknessRange:[180,520], envMap:ENV_SPACE, envMapIntensity:2, emissive:new THREE.Color('#2a4bd8'), emissiveIntensity:.3 }));
    const core = ball(g, .05, glowMat('#ffffff',1.3), 0,0,0); halo(core, .2, '#6fb0ff', .5);
    return { marks:[mark(g, ...K(.5)), mark(g, ...K(2.4)), mark(g, ...K(4.6))], update(time){ core.scale.setScalar(1 + .25*Math.sin(time*2.4)); } };
  },
  /* 유리 구슬: 속에서 두 고리가 서로 다른 방향으로 돈다 */
  orb(g){
    mesh(g, new THREE.SphereGeometry(.45,48,32), glassMat({ color:'#7ab8ff', edge:'#ffffff', alpha:.16, rim:.7, shine:1.2 })).renderOrder = 3;
    const core = ball(g, .09, glowMat('#ffd27a',1.3), 0,0,0); halo(core, .28, '#ffb050', .6);
    const rings = [[.3,'#4fe0f4',.2,0],[.37,'#c08bff',-.9,.6]].map(([r,c,rx,rz]) => { const s = new THREE.Group(); s.rotation.set(rx,0,rz); g.add(s); mesh(s, new THREE.TorusGeometry(r,.008,8,96), gem(c,.8)); const b = ball(s, .03, glowMat('#ffffff',1.3), r,0,0); halo(b, .08, c, .6); return { s, b, r }; });
    return { marks:[mark(g, 0,.45,0), mark(rings[0].s, .3,0,0), mark(rings[1].s, -.37,0,0)],
      update(time){ rings.forEach((o,i) => { o.s.rotation.y = time*(i ? -.7 : .9); const a = time*1.4 + i*2; o.b.position.set(Math.cos(a)*o.r, Math.sin(a)*o.r, 0); }); } };
  },
  /* 누리텍 이름과 로고: 앞면은 붓결이 있는 볼록한 금속, 글자는 크롬 */
  nuritech(g){
    /* 글자: 가운데에 지평선이 비친 크롬 */
    const chromeTex = tex(canvas(64,256,(x,W,H)=>{ x.fillStyle = lin(x,0,0,0,H,['#ffffff','#e4eeff','#a9c0e8','#5d77ac','#f2f7ff','#c4d6f6','#7f98c8']); x.fillRect(0,0,W,H); brushed(x,W,H,160,.16,.1); }));
    const word = phy({ map:chromeTex, metalness:.7, roughness:.18, clearcoat:1, clearcoatRoughness:.06, envMap:ENV_SPACE, envMapIntensity:1.8, emissive:new THREE.Color('#ffffff'), emissiveMap:chromeTex, emissiveIntensity:.3 });
    const H = .15, w = wordmark(g, H, word, .05); w.position.set(-w.userData.width/2, -.34, -.025);
    /* 로고의 옆면 */
    const e = new THREE.Shape();
    e.moveTo(.04,0); e.lineTo(.5,0); e.quadraticCurveTo(1,0,1,.5); e.lineTo(1,.96); e.quadraticCurveTo(1,1,.96,1); e.lineTo(.5,1); e.quadraticCurveTo(0,1,0,.5); e.lineTo(0,.04); e.quadraticCurveTo(0,0,.04,0);
    const eg = new THREE.ExtrudeGeometry(e, { depth:.2, bevelEnabled:true, bevelThickness:.03, bevelSize:.018, bevelSegments:3, curveSegments:32 });
    eg.translate(-.5,-.5,-.1); eg.scale(.46,.46,.46);
    const logo = new THREE.Group(); logo.position.set(0,.18,0); g.add(logo);
    mesh(logo, eg, gem('#1e5bff',.28,{ roughness:.14 }));
    /* 로고의 앞뒤 면: 대각선 빛의 흐름과 붓결을 입힌 볼록한 판 */
    const faceTex = tex(canvas(512,512,(x,W,H)=>{
      x.fillStyle = lin(x,0,0,W,H,['#9fd4ff','#2f78ff','#0c2f9e','#1e5bff','#68b8ff','#123cae','#071c66']); x.fillRect(0,0,W,H);
      blob(x, W*.3, H*.24, W*.38, '210,240,255', .5); blob(x, W*.74, H*.78, W*.4, '90,60,220', .45);
      brushed(x,W,H,1500,.12,.14);
    }));
    const face = phy({ map:faceTex, metalness:.8, roughness:.24, clearcoat:1, clearcoatRoughness:.04, envMap:ENV_SPACE, envMapIntensity:1.9, emissive:new THREE.Color('#ffffff'), emissiveMap:faceTex, emissiveIntensity:.26 });
    const xR = y => y < .5 ? .5 + Math.sqrt(2*y) - y : 1, xL = y => 1 - xR(1-y);
    const pillow = (S, front) => surf(48,48,(u,v) => {
      const uu = front ? u : 1-u, x = lerp(xL(v), xR(v), uu);
      const bulge = (1 - Math.pow(Math.abs(2*u-1), 2.4))*(1 - Math.pow(Math.abs(2*v-1), 2.4));
      return [(x-.5)*S, (v-.5)*S, (front ? 1 : -1)*(.062 + .04*bulge), x, v];
    });
    for (const f of [true,false]) mesh(logo, pillow(.462,f), face);
    /* 천천히 지나가는 빛줄기 */
    const sweepTex = tex(canvas(512,512,(x,W,H)=>{
      for (const [dx,wd,a] of [[0,64,.55],[62,14,.4]]){
        x.save(); x.transform(1,0,.34,1,-.17*W,0);
        x.fillStyle = lin(x, W*.42+dx,0, W*.42+dx+wd,0, ['rgba(255,255,255,0)',`rgba(255,255,255,${a})`,'rgba(255,255,255,0)']); x.fillRect(W*.42+dx, 0, wd, H); x.restore();
      }
    }));
    sweepTex.wrapS = THREE.RepeatWrapping;
    const sweepM = additive('#d8f0ff', .8, sweepTex);
    mesh(logo, pillow(.462,true), sweepM, 0,0,.0015);
    /* 앞뒤 테두리의 크롬 선 */
    const rim = metal('#eaf4ff', { roughness:.08, emissive:new THREE.Color('#4a6c9c'), emissiveIntensity:.6 });
    const line = []; const S = .462, put = (x,y) => line.push([(x-.5)*S, (y-.5)*S]);
    for (let i=0;i<=24;i++){ const y = i/24, yy = y*y; put(xR(yy), yy); }          // 아래 모서리에서 곡선이 급해 촘촘히
    for (let i=0;i<=24;i++){ const y = i/24, yy = 1 - y*y; put(xL(yy), yy); }
    for (const z of [.064,-.064]){
      const c = new THREE.CatmullRomCurve3([...line, line[0]].map(([x,y]) => V3(x,y,z)), false, 'catmullrom', .1);
      mesh(logo, new THREE.TubeGeometry(c, 220, .0065, 8, false), rim);
    }
    const r1 = mesh(g, new THREE.TorusGeometry(.4,.0065,10,128), gem('#4fe0f4',.75,{ roughness:.1 }), 0,.18,0);
    for (const side of [1,-1]) label(g, 1.0,.13, (x,W,Hh)=>text(x,'주식회사 누리텍',W/2,Hh/2,Hh*.66,'#cfeaff',{sp:Hh*.28,max:W}), 0,-.47,side*.03, side > 0 ? 0 : PI);
    return { marks:[mark(logo, -.1,.07,.105), mark(g, -.4,-.27,.04), mark(g, .4,-.27,.04)],
      update(time){ r1.rotation.set(PI/2 + Math.sin(time*.7)*.5, time*.5, 0); logo.rotation.y = Math.sin(time*.9)*.32; sweepTex.offset.x = -((time*.22) % 1); } };
  }
};
/* 누리텍 글자는 뒷면에서 거꾸로 보이므로, 단상에 있을 때는 한 바퀴 돌지 않고 좌우로만 흔든다 */
const SWAY = { nuritech:true, photo:true };
/* 크게 볼 때 화면 정가운데에 오도록 올리거나 내리는 높이 (모형 좌표) */
const CENTER = { superconductor:.06, nuritech:.04 };
