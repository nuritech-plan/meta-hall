'use strict';
/* 재질: 화이트 퓨처 랩. 색과 광택을 바꾸려면 makeMaterials 를 고친다 */
const std = o => new THREE.MeshStandardMaterial(o);
const phy = o => new THREE.MeshPhysicalMaterial(o);
const basic = o => new THREE.MeshBasicMaterial(o);
const glowMat = (hex, k=1) => { const m = basic({ color: new THREE.Color(hex).multiplyScalar(k) }); m.toneMapped = false; return m; };
function additive(hex, opacity, map){ const m = basic({ color:hex, map:map||glowTex, transparent:true, opacity, depthWrite:false, blending:THREE.AdditiveBlending }); m.toneMapped = false; return m; }
const M = {};
function makeMaterials(){
  M.floor = std({ map:tex(floorCanvas('#c9d1da','110,126,146','rgba(90,108,130,.45)')), roughness:.16, metalness:.06, envMapIntensity:.7 });
  M.white = phy({ color:'#e9eef4', roughness:.24, clearcoat:.8, clearcoatRoughness:.1, envMapIntensity:.55 });
  M.panel = std({ color:'#dbe2ea', roughness:.62, envMapIntensity:.4 });
  M.panelDeep = std({ color:'#aebccb', roughness:.7, envMapIntensity:.35 });
  M.wall = std({ map:tex(marbleCanvas(1024,512,'#dde4ec','140,156,176',{n:3,width:9}),4,1), roughness:.5, envMapIntensity:.4 });
  M.metal = std({ color:'#b9c5d2', metalness:1, roughness:.28 });
  M.navy = std({ color:'#14233b', metalness:.6, roughness:.3 });
  M.cobalt = phy({ color:'#1e5bff', metalness:.5, roughness:.24, clearcoat:1 });
  M.black = std({ color:'#101722', metalness:.5, roughness:.22 });
  M.plaster = std({ color:'#e6ecf2', roughness:.95, envMapIntensity:.3 });
  M.light = glowMat('#eaf6ff', 1.2);
  M.cyan = glowMat('#35d6e8', 1.05);
  M.blue = glowMat('#3d7bff', 1.15);
}
