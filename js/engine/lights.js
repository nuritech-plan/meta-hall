'use strict';
/* 조명: 구역마다 점광원 4개의 위치·색·세기 */
const LIGHTS = (() => { // 구역별 점광원 4개: [x,y,z,색,세기,거리]
  const h = (x,y,z,c,i,d) => [...hallWorld(x,y,z), c, i, d];
  return [
    { exp:.86, hemi:.9, spot:24, l:[[.2,3.0,.4,'#eef7ff',9,9],[-1.9,2.1,-3.35,'#5fd8ff',3,3.6],[2.7,3.0,-2.7,'#e8f2ff',6,7],[-2.5,2.05,-.6,'#f2f8ff',3,5]] },
    { exp:.98, hemi:.7, spot:0, l:[h(0,6.5,4.5,'#eef5ff',70,24), h(-6.5,3.8,-1,'#5fa8ff',38,16), h(6.5,3.8,-1,'#5fe6ff',38,16), h(0,7,-6,'#b8d4ff',60,22)] }
  ];
})();
const tmpC = [];
function setupLights(){
  hemi = new THREE.HemisphereLight('#eef6ff', '#4a5870', 1.0); scene.add(hemi);
  const dir = new THREE.DirectionalLight('#eef6ff', .35); dir.position.set(-3,6,5); scene.add(dir);
  shadowSpot = new THREE.SpotLight('#edf6ff', 26, 12, .72, .85, 1.6);
  shadowSpot.position.set(1.6,3.65,1.1); shadowSpot.target.position.set(-.6,.8,-2.5); shadowSpot.castShadow = true;
  shadowSpot.shadow.mapSize.set(MOBILE?1024:2048, MOBILE?1024:2048); shadowSpot.shadow.bias = -.0002; shadowSpot.shadow.normalBias = .012; shadowSpot.shadow.radius = 4;
  scene.add(shadowSpot, shadowSpot.target);
  for (let i=0;i<4;i++){ const p = new THREE.PointLight('#ffffff', 1, 8, 1.8); scene.add(p); lamps.push(p); tmpC.push(new THREE.Color()); }
}
function applyLights(zf){
  const i = Math.min(Math.floor(zf), LIGHTS.length-2), k = smooth(clamp(zf - i,0,1)), A = LIGHTS[i], B = LIGHTS[i+1];
  renderer.toneMappingExposure = lerp(A.exp,B.exp,k); hemi.intensity = lerp(A.hemi,B.hemi,k); shadowSpot.intensity = lerp(A.spot,B.spot,clamp(zf*1.4,0,1));
  lamps.forEach((p,n)=>{ const a = A.l[n], b = B.l[n];
    p.position.set(lerp(a[0],b[0],k), lerp(a[1],b[1],k), lerp(a[2],b[2],k));
    p.color.set(a[3]).lerp(tmpC[n].set(b[3]),k); p.intensity = lerp(a[4],b[4],k); p.distance = lerp(a[5],b[5],k); });
}
