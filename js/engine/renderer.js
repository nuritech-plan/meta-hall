'use strict';
/* 렌더러, 카메라, 반사용 환경 */
let sun, floorFx, hallFx, mirrorRT, mirrorCam, shadowSpot, lamps = [], hemi, reflectOn = !MOBILE;

function setupRenderer(){
  renderer = new THREE.WebGLRenderer({ canvas:$('#gl'), antialias:true, powerPreference:'high-performance' });
  /* 휴대폰은 다른 앱을 쓰는 동안 3D 화면을 거둬 가기도 한다. 되돌아오면 반사에 쓰는 그림이 비어 있으므로 새로 불러온다 */
  $('#gl').addEventListener('webglcontextrestored', () => location.reload());
  renderer.setPixelRatio(Perf.pixelRatio()); renderer.setSize(innerWidth, innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  MAXANI = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  scene = new THREE.Scene(); scene.background = new THREE.Color('#010206');
  camera = new THREE.PerspectiveCamera(55, innerWidth/innerHeight, .1, 420); camera.rotation.order = 'YXZ';
}
function setupEnvironment(){
  /* 광택 재질에 비칠 스튜디오 환경: 흰 벽과 푸른 빛 패널 */
  const env = new THREE.Scene();
  const room = basic({ color:new THREE.Color(.17,.2,.25), side:THREE.BackSide }); mesh(env, new THREE.BoxGeometry(12,7,12), room);
  const panel = (w,h,col,x,y,z,rx,ry) => { const m = basic({ color:new THREE.Color(...col), side:THREE.DoubleSide }); plane(env,w,h,m,x,y,z,rx,ry,0); };
  panel(5,3,[2.3,2.45,2.6], 0,3.4,0, PI/2,0);
  panel(1,4.5,[2.8,3.0,3.2], -5.8,.5,2, 0,PI/2);
  panel(.8,4,[.5,1.5,2.4], 5.8,.4,-2, 0,-PI/2);
  panel(6,2,[.85,.95,1.1], 0,.8,5.8, 0,PI);
  panel(8,.5,[.6,1.5,1.9], 0,2.2,-5.8, 0,0);
  panel(12,12,[.24,.28,.34], 0,-3.4,0, -PI/2,0);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(env, .04).texture; buildSpaceEnv(pm); pm.dispose();
}
