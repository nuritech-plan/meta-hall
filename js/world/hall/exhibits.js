'use strict';
/* 발표물 6점의 모형. 각 함수는 반지름 0.6 안팎의 모형을 group 에 만들고, 움직임 함수 (t) 를 돌려준다.
   순서는 content/schema.js 의 EXHIBIT_KEYS 와 같다 */
const lit = (hex, k=.55, o={}) => std({ color:hex, emissive:new THREE.Color(hex), emissiveIntensity:k, roughness:.3, metalness:.25, ...o });
function bond(B, a, b, r, mat){
  const d = b.clone().sub(a), L = d.length(), mid = a.clone().add(b).multiplyScalar(.5);
  B.addMatrix(new THREE.CylinderGeometry(r,r,L,8), mat, new THREE.Matrix4().compose(mid, new THREE.Quaternion().setFromUnitVectors(V3(0,1,0), d.normalize()), V3(1,1,1)));
}
const MODELS = {
  /* 리만 가설: 임계선 위의 영점에서 가라앉는 물결 면 */
  riemann(g){
    const zeros = [14.13,21.02,25.01,30.42,32.94,37.59], NX = 70, NZ = 28, t0 = 11, t1 = 41;
    const tx = t => lerp(-.62,.62,(t-t0)/(t1-t0));
    const height = (u,v,time) => {
      const t = lerp(t0,t1,u), s = v - .5;
      let d = 9; for (const z of zeros) d = Math.min(d, Math.abs(t-z));
      return .24*Math.tanh(Math.hypot(s*3.4, d/1.25)) - .1 + .055*Math.sin(t*.85 - time*1.7)*Math.sin(s*5 + time*.8);
    };
    const geo = surf(NX, NZ, (u,v) => [lerp(-.62,.62,u), height(u,v,0), lerp(-.36,.36,v)]);
    const colors = [], a = new THREE.Color('#1b3fd1'), b = new THREE.Color('#49f0ff');
    for (let j=0;j<=NZ;j++) for (let i=0;i<=NX;i++){ const k = clamp((height(i/NX,j/NZ,0)+.12)/.32,0,1), c = a.clone().lerp(b,k); colors.push(c.r,c.g,c.b); }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors,3));
    const surfM = basic({ vertexColors:true, side:THREE.DoubleSide, transparent:true, opacity:.72 }); surfM.toneMapped = false;
    mesh(g, geo, surfM);
    const wire = basic({ color:'#dff6ff', wireframe:true, transparent:true, opacity:.2, depthWrite:false }); wire.toneMapped = false;
    mesh(g, geo, wire);
    mesh(g, new THREE.CylinderGeometry(.008,.008,1.3,8), glowMat('#ffd25a',1.1), 0,-.085,0).rotation.z = PI/2;
    const dots = zeros.map(z => ball(g, .032, glowMat('#ffe28a',1.3), tx(z), -.085, 0));
    const p = geo.attributes.position;
    return time => {
      for (let j=0;j<=NZ;j++) for (let i=0;i<=NX;i++) p.setY(j*(NX+1)+i, height(i/NX,j/NZ,time));
      p.needsUpdate = true;
      dots.forEach((d,i) => d.scale.setScalar(1 + .35*Math.max(0, Math.sin(time*2.2 - i*.8))));
    };
  },
  /* 새로 조합한 DNA: 세 가닥 나선 */
  dna(g){
    const strands = ['#35d6e8','#ff6fae','#b8f25a'].map(c => lit(c,.6)), rung = lit('#dfe9ff',.35);
    const at = (t,k) => { const a = t*TAU*1.7 + k*TAU/3, r = .25 + .04*Math.sin(t*PI*3); return V3(Math.cos(a)*r, lerp(-.62,.62,t), Math.sin(a)*r); };
    const B = new Batch();
    strands.forEach((m,k) => {
      const pts = []; for (let i=0;i<=60;i++) pts.push(at(i/60,k));
      B.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, .024, 8, false), m);
      for (let i=0;i<=16;i++){ const p = at(i/16,k); B.add(new THREE.SphereGeometry(.042,12,10), m, p.x,p.y,p.z); }
    });
    for (let i=0;i<=16;i++){ const c = V3(0, lerp(-.62,.62,i/16), 0); for (let k=0;k<3;k++) bond(B, at(i/16,k), c, .009, rung); B.add(new THREE.SphereGeometry(.026,10,8), rung, c.x,c.y,c.z); }
    B.flush(g);
    return () => {};
  },
  /* 새 원소: 원자핵과 전자 궤도 */
  element(g){
    const proton = lit('#ff5d73',.5), neutron = lit('#7aa7ff',.4), N = 58, B = new Batch(), ng = new THREE.SphereGeometry(.058,14,10);
    for (let i=0;i<N;i++){
      const y = 1 - 2*(i+.5)/N, r = Math.sqrt(1-y*y), a = i*2.39996, k = .19*Math.cbrt(((i*7)%N+4)/(N+3));
      B.add(ng, i%2 ? proton : neutron, Math.cos(a)*r*k, y*k, Math.sin(a)*r*k);
    }
    B.flush(g);
    const orbit = glowMat('#6fe6ff',.8), e = glowMat('#ffffff',1.4);
    const shells = [[.33,.25,.1],[.45,-.9,.5],[.57,1.15,-.45],[.62,.15,1.2]].map(([r,rx,rz],n) => {
      const s = new THREE.Group(); s.rotation.set(PI/2+rx, 0, rz); g.add(s);
      mesh(s, new THREE.TorusGeometry(r,.0045,8,96), orbit);
      const els = Array.from({ length:n+1 }, () => ball(s, .026, e, r,0,0));
      return { r, els, v:1.9 - n*.3 };
    });
    return time => shells.forEach(s => s.els.forEach((m,i) => { const a = time*s.v + i*TAU/s.els.length; m.position.set(Math.cos(a)*s.r, Math.sin(a)*s.r, 0); }));
  },
  /* 새로 찾은 태양계 행성의 위치 */
  planet(g){
    const S = new THREE.Group(); g.add(S);
    ball(S, .1, glowMat('#ffc24a',1.35), 0,0,0);
    mesh(S, new THREE.PlaneGeometry(.55,.55), additive('#ffb030',.55), 0,0,0).rotation.x = -PI/2;
    const line = glowMat('#7fa8e8',.65);
    const list = [[.15,.015,'#b9aaa0',1.6],[.2,.022,'#e8c27a',1.2],[.25,.024,'#4f9cff',1.0],[.3,.019,'#e5764f',.8],[.37,.05,'#d8b48c',.45],[.43,.042,'#e6d39a',.34],[.49,.031,'#8fdbe0',.24],[.55,.03,'#5575e8',.19]];
    const planets = list.map(([r,size,c,v],i) => {
      mesh(S, new THREE.TorusGeometry(r,.0022,6,128), line).rotation.x = PI/2;
      const p = ball(S, size, lit(c,.45), r,0,0);
      if (i === 5) mesh(p, new THREE.TorusGeometry(size*1.7,.006,6,48), lit('#e6d39a',.5)).rotation.x = PI/2 - .35;
      return { p, r, v, a:i*2.1 };
    });
    /* 새 행성: 기울어진 먼 궤도 */
    const O = new THREE.Group(); O.rotation.set(.28,0,.2); S.add(O);
    mesh(O, new THREE.TorusGeometry(.68,.004,6,160), glowMat('#35f0c8',1)).rotation.x = PI/2;
    const nova = ball(O, .046, glowMat('#58ffd6',1.35), .68,0,0);
    const halo = mesh(nova, new THREE.TorusGeometry(.082,.005,8,48), glowMat('#c8fff0',1.2));
    return time => {
      planets.forEach(o => { const a = o.a + time*o.v*.5; o.p.position.set(Math.cos(a)*o.r, 0, Math.sin(a)*o.r); });
      const a = .7 + time*.07; nova.position.set(Math.cos(a)*.68, 0, Math.sin(a)*.68);
      halo.scale.setScalar(1 + .35*(.5+.5*Math.sin(time*3))); halo.rotation.y = time;
    };
  },
  /* 상온 초전도체: 결정 위에 떠오른 자석과 자기력선 */
  superconductor(g){
    const copper = lit('#ff9a52',.45,{ metalness:.6 }), ox = lit('#58d5ff',.45), link = lit('#9fb3d1',.2), B = new Batch();
    const P = (i,j,k) => V3((i-2)*.2, -.42 + k*.15, (j-2)*.2);
    for (let i=0;i<5;i++) for (let j=0;j<5;j++) for (let k=0;k<3;k++){
      const p = P(i,j,k), odd = (i+j+k)%2;
      B.add(new THREE.SphereGeometry(odd ? .036 : .052,14,10), odd ? ox : copper, p.x,p.y,p.z);
      if (i<4) bond(B,p,P(i+1,j,k),.008,link); if (j<4) bond(B,p,P(i,j+1,k),.008,link); if (k<2) bond(B,p,P(i,j,k+1),.008,link);
    }
    B.flush(g);
    const magnet = new THREE.Group(); g.add(magnet);
    mesh(magnet, new THREE.CylinderGeometry(.24,.24,.07,48), std({ color:'#d9e2ee', metalness:1, roughness:.18, emissive:new THREE.Color('#334866'), emissiveIntensity:.5 }));
    mesh(magnet, new THREE.TorusGeometry(.245,.008,8,64), glowMat('#ff5d8f',1.1)).rotation.x = PI/2;
    const field = glowMat('#c58bff',.9), F = new Batch();
    for (let n=0;n<10;n++){
      const a = n/10*TAU, out = (r,y) => V3(Math.cos(a)*r, y, Math.sin(a)*r);
      const c = new THREE.CatmullRomCurve3([out(.12,.04), out(.2,.22), out(.46,.2), out(.55,-.02), out(.45,-.09)]);
      F.add(new THREE.TubeGeometry(c, 40, .0042, 6, false), field);
    }
    F.flush(magnet);
    return time => { magnet.position.y = .22 + .055*Math.sin(time*1.4); magnet.rotation.y = -time*.8; };
  },
  /* 누리텍 이름과 로고 */
  nuritech(g){
    const word = lit('#f2f7ff',.55), mark = lit('#1e5bff',.75,{ metalness:.5 });
    const H = .15, w = wordmark(g, H, word, .05); w.position.set(-w.userData.width/2, -.34, -.025);
    const e = new THREE.Shape();
    e.moveTo(.04,0); e.lineTo(.5,0); e.quadraticCurveTo(1,0,1,.5); e.lineTo(1,.96); e.quadraticCurveTo(1,1,.96,1); e.lineTo(.5,1); e.quadraticCurveTo(0,1,0,.5); e.lineTo(0,.04); e.quadraticCurveTo(0,0,.04,0);
    const eg = new THREE.ExtrudeGeometry(e, { depth:.2, bevelEnabled:true, bevelThickness:.03, bevelSize:.018, bevelSegments:2, curveSegments:24 });
    eg.translate(-.5,-.5,-.1); eg.scale(.46,.46,.46);
    const logo = mesh(g, eg, mark, 0,.18,0);
    const r1 = mesh(g, new THREE.TorusGeometry(.4,.006,8,96), glowMat('#35d6e8',1.1), 0,.18,0);
    for (const side of [1,-1]) label(g, 1.0,.13, (x,W,Hh)=>text(x,'주식회사 누리텍',W/2,Hh/2,Hh*.66,'#bfe8ff',{sp:Hh*.28,max:W}), 0,-.47,side*.03, side > 0 ? 0 : PI);
    return time => { r1.rotation.set(PI/2 + Math.sin(time*.7)*.5, time*.5, 0); logo.rotation.y = Math.sin(time*.9)*.5; };
  }
};
/* 누리텍 글자는 뒷면에서 거꾸로 보이므로, 단상에 있을 때는 한 바퀴 돌지 않고 좌우로만 흔든다 */
const SWAY = { nuritech:true, riemann:false };
