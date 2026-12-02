'use strict';
/* 로비: 라운지, 빛 기둥, 전시장 안내판 */
/* 장식장: 어두운 유리관 안에서 금속 나선이 홀로그램 빛에 감싸여 돌아간다 */
function lightColumn(g, x, z, k=1){
  const dark = metal('#2a3a58', { roughness:.22, envMapIntensity:1.3 }), silver = metal('#e4edfa', { roughness:.1 });
  const B = new Batch();
  B.add(new THREE.CylinderGeometry(.27*k,.31*k,.22*k,48), dark, x,.11*k,z);
  B.add(new THREE.TorusGeometry(.272*k,.009*k,10,64), silver, x,.22*k,z, PI/2);
  B.add(new THREE.CylinderGeometry(.23*k,.23*k,.014,48), M.cyan, x,.228*k,z);
  B.add(new THREE.CylinderGeometry(.2*k,.21*k,.09*k,48), dark, x,2.24*k,z);
  B.add(new THREE.TorusGeometry(.204*k,.008*k,10,64), silver, x,2.197*k,z, PI/2);
  B.add(new THREE.CylinderGeometry(.17*k,.17*k,.01,48), M.cyan, x,2.19*k,z);
  B.flush(g, { cast:true });

  /* 나선: 무지갯빛 금속 두 가닥, 은빛 가로대, 빛나는 마디 */
  const spin = new THREE.Group(); spin.position.set(x,0,z); g.add(spin);
  const strand = ['#35d6e8','#8d6bff'].map(c => metal(c, { roughness:.14, iridescence:1, iridescenceIOR:1.7, iridescenceThicknessRange:[160,520], emissive:new THREE.Color(c), emissiveIntensity:.14 }));
  const node = glowMat('#bff8ff', 1.15);
  const at = (t, s) => { const a = t*TAU*2.2 + s*PI; return V3(Math.cos(a)*.115*k, (.36 + t*1.72)*k, Math.sin(a)*.115*k); };
  const H = new Batch();
  for (const s of [0,1]){
    const curve = new THREE.CatmullRomCurve3(Array.from({ length:67 }, (_,i) => at(i/66, s)));
    H.add(new THREE.TubeGeometry(curve, 180, .017*k, 10, false), strand[s]);
  }
  for (let i=0;i<22;i++){
    const t = (i+.5)/22, p = at(t,0), q = at(t,1);
    bond(H, p, q, .0055*k, silver);
    for (const [c,s] of [[p,0],[q,1]]){ H.add(new THREE.SphereGeometry(.027*k,16,12), strand[s], c.x,c.y,c.z); H.add(new THREE.SphereGeometry(.008*k,8,6), node, c.x*1.24,c.y,c.z*1.24); }
  }
  H.flush(spin);
  /* 홀로그램: 위아래로 훑는 빛 고리와 주사선 */
  mesh(spin, new THREE.CylinderGeometry(.158*k,.158*k,1.86*k,48,1,true), glassMat({ color:'#1fd8ff', edge:'#9ff4ff', alpha:.025, rim:.3, shine:0, scan:90, add:true }), 0,1.22*k,0);
  const scanM = basic({ color:'#8ff2ff', transparent:true, opacity:.85, depthWrite:false, blending:THREE.AdditiveBlending }); scanM.toneMapped = false;
  const ring = mesh(g, new THREE.TorusGeometry(.165*k,.006*k,8,64), scanM, x,1.2*k,z); ring.rotation.x = PI/2;

  /* 유리관: 뒤쪽은 어두운 연기색, 앞쪽은 반사광만 */
  const tube = new THREE.CylinderGeometry(.19*k,.19*k,1.96*k,56,1,true);
  mesh(g, tube, glassMat({ color:'#06142a', edge:'#2a5a86', alpha:.8, rim:.15, shine:.15, side:THREE.BackSide }), x,1.22*k,z);
  mesh(g, tube, glassMat({ color:'#7fc4e8', edge:'#eafaff', alpha:.04, rim:.7, shine:1.1 }), x,1.22*k,z).renderOrder = 3;
  contactShadow(g, x,z, .95*k,.95*k, .4);
  tickers.push({ zone:0, fn:() => { const t = REDUCED ? 0 : clockT; spin.rotation.y = t*.75; ring.position.y = (1.22 + .84*Math.sin(t*.8 + x))*k; } });
}

function buildLounge(g){
  const B = new Batch();
  /* 좌측 벽면: 흰 패널과 문 */
  B.box(3.34,4.35,.2, M.panel, -5.82,2.175,-4.3);
  for (const x of [-6.9,-5.82,-4.74]) B.box(.014,3.4,.02, M.cyan, x,1.8,-4.19);
  for (const x of [-5.92,-5.72]) B.box(.025,.9,.04, M.metal, x,1.15,-4.15);
  B.box(3.34,.012,.02, M.metal, -5.82,2.95,-4.19);
  /* 캡슐형 소파 */
  const soft = (w,h,d,r,mat,x,y,z,ry=0) => B.add(roundedSlab(w,h,d,r,.06), mat, x,y,z, 0,ry,0);
  soft(2.5,.3,.92,.14, M.white, -6.55,.34,-.9, PI/2);
  soft(2.4,.62,.22,.3, M.white, -6.93,.76,-.9, PI/2);
  for (const dz of [-.56,.56]) soft(1.04,.13,.7,.06, M.cobalt, -6.48,.52,-.9+dz, PI/2);
  B.box(.62,.1,2.2, M.cyan, -6.55,.12,-.9);
  B.add(new THREE.CylinderGeometry(.4,.4,.03,48), M.white, -5.2,.46,-.35);
  B.add(new THREE.CylinderGeometry(.04,.12,.44,24), M.metal, -5.2,.22,-.35);
  B.add(new THREE.TorusGeometry(.36,.006,8,64), M.cyan, -5.2,.44,-.35, PI/2);
  /* 좌우 측벽의 세로 빛 줄 */
  for (let z=-3.2; z<9; z+=1.55){ B.box(.03,3.9,.025, M.metal, -7.37,1.95,z); B.box(.03,3.9,.025, M.metal, 6.955,1.95,z); }
  for (const z of [-2.4,.7,3.8]){ B.box(.02,3.1,.07, M.cyan, -7.385,1.95,z); B.box(.02,3.1,.07, M.cyan, 6.965,1.95,z); }
  B.flush(g, { cast:true, receive:true });
  contactShadow(g,-6.55,-.9,1.7,3.2,.4); contactShadow(g,-5.2,-.35,1.1,1.1,.3);
  for (const z of [-2.4,.7,3.8]){ decal(g,1.5,3.4, additive('#59c8ff',.14,washTex), -7.35,2.2,z, 0, PI/2); decal(g,1.5,3.4, additive('#59c8ff',.14,washTex), 6.935,2.2,z, 0, -PI/2); }
  lightColumn(g, -4.85, -3.35, 1.05);
  lightColumn(g, 6.45, 2.4, .95);
  /* 전시장 안내 */
  const sign = new THREE.Group(); sign.position.set(5.45, 3.2, -4.12); g.add(sign);
  mesh(sign, roundedSlab(2.5,.5,.05,.1), M.navy);
  label(sign, 2.4,.46, (x,W,H)=>{ text(x,CONTENT.names.hall.toUpperCase(),W*.45,H*.34,H*.27,'#8fe9f5',{f:F_EN,w:500,sp:H*.08,max:W*.8}); text(x,CONTENT.names.venue,W*.45,H*.73,H*.24,'#eef5ff',{max:W*.8}); text(x,'↑',W*.91,H*.5,H*.5,'#8fe9f5',{f:F_EN,w:300}); }, 0,0,.03);
}
