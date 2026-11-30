'use strict';
/* 로비: 라운지, 빛 기둥, 전시장 안내판 */
function lightColumn(g, x, z, k=1){
  const B = new Batch();
  B.add(new THREE.CylinderGeometry(.27*k,.31*k,.22*k,40), M.white, x,.11*k,z);
  B.add(new THREE.CylinderGeometry(.272*k,.272*k,.018,40), M.cyan, x,.23*k,z);
  B.add(new THREE.CylinderGeometry(.2*k,.2*k,.07*k,40), M.metal, x,2.23*k,z);
  for (let i=0;i<22;i++){
    const t = i/21, a = t*TAU*2.2, y = (.38 + t*1.68)*k;
    for (const s of [0,PI]) B.add(new THREE.SphereGeometry(.028*k,10,8), s ? M.blue : M.cyan, x+Math.cos(a+s)*.12*k, y, z+Math.sin(a+s)*.12*k);
  }
  B.flush(g, { cast:true });
  const glass = phy({ color:'#cfefff', transparent:true, opacity:.14, roughness:.05, envMapIntensity:1.5, depthWrite:false, side:THREE.DoubleSide });
  mesh(g, new THREE.CylinderGeometry(.19*k,.19*k,1.95*k,40,1,true), glass, x,1.22*k,z);
  contactShadow(g, x,z, .95*k,.95*k, .4);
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
  label(sign, 2.4,.46, (x,W,H)=>{ text(x,'RESEARCH DOME',W*.45,H*.34,H*.27,'#8fe9f5',{f:F_EN,w:500,sp:H*.08}); text(x,'연구 발표 전시장',W*.45,H*.73,H*.24,'#eef5ff'); text(x,'↑',W*.91,H*.5,H*.5,'#8fe9f5',{f:F_EN,w:300}); }, 0,0,.03);
}
