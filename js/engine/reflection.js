'use strict';
/* 바닥 반사 */
function setupReflection(){
  mirrorRT = new THREE.WebGLRenderTarget(512,512,{ type:THREE.HalfFloatType });
  mirrorCam = new THREE.PerspectiveCamera();
  const mirrorMat = strength => new THREE.ShaderMaterial({
    uniforms:{ map:{value:mirrorRT.texture}, texM:{value:new THREE.Matrix4()}, strength:{value:strength} },
    vertexShader:`uniform mat4 texM; varying vec4 vP; varying vec3 vW;
      void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vP = texM * w; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader:`uniform sampler2D map; uniform float strength; varying vec4 vP; varying vec3 vW;
      void main(){
        vec2 uv = vP.xy / vP.w;
        float g = sin(vW.x*37.0+sin(vW.z*23.0))*sin(vW.z*41.0)*0.0006;
        vec3 c = vec3(0.0);
        for (int i=-1;i<=1;i++) for (int j=-2;j<=2;j++) c += texture2D(map, uv + vec2(float(i)*0.0034+g, float(j)*0.0042)).rgb;
        c /= 15.0;
        vec3 v = normalize(cameraPosition - vW);
        float f = mix(0.13, 0.62, pow(1.0 - clamp(v.y,0.0,1.0), 2.6)) * strength;
        gl_FragColor = vec4(c, f);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent:true, depthWrite:false });
  floorFx = new THREE.Mesh(new THREE.PlaneGeometry(14.5,21.4), mirrorMat(1)); floorFx.rotation.x = -PI/2; floorFx.position.set(-.25,.0025,6.3); floorFx.renderOrder = 1; scene.add(floorFx);
  /* 전시장 단상: 검은 유리처럼 발표물이 비친다 */
  hallFx = new THREE.Mesh(new THREE.CircleGeometry(HALL.daisR - .1, 96), mirrorMat(.85)); hallFx.rotation.x = -PI/2; hallFx.renderOrder = 1; hallFx.visible = false;
  hallFx.position.set(...hallWorld(0, HALL.daisH + .006, 0)); scene.add(hallFx);
}
const mv = { look:null, tgt:null, up:null };
/* hall 을 켜면 단상 높이의 거울, 아니면 로비 바닥의 거울을 그린다 */
function renderMirror(hall){
  if (!mv.look){ mv.look = V3(); mv.tgt = V3(); mv.up = V3(); }
  const fx = hall ? hallFx : floorFx, h = hall ? HALL.y + HALL.daisH : 0;
  camera.updateMatrixWorld();
  const e = camera.matrixWorld.elements;
  const fwd = V3(-e[8],-e[9],-e[10]), up = V3(e[4],e[5],e[6]), p = V3(e[12],e[13],e[14]);
  mirrorCam.position.set(p.x, 2*h - p.y, p.z);
  mirrorCam.up.set(up.x,-up.y,up.z);
  mirrorCam.lookAt(p.x+fwd.x, 2*h - (p.y+fwd.y), p.z+fwd.z);
  mirrorCam.updateMatrixWorld();
  mirrorCam.projectionMatrix.copy(camera.projectionMatrix);
  mirrorCam.projectionMatrix.elements[8] *= -1;   // 거울 카메라는 좌우가 바뀌므로 화면 밀림도 반대로
  mirrorCam.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
  fx.material.uniforms.texM.value.set(.5,0,0,.5, 0,.5,0,.5, 0,0,.5,.5, 0,0,0,1).multiply(mirrorCam.projectionMatrix).multiply(mirrorCam.matrixWorldInverse);
  floorFx.visible = hallFx.visible = false;
  const hide = hall ? hallMirrorHide : reflectHidden, vis = hide.map(o=>o.visible); hide.forEach(o=>o.visible=false);
  renderer.setRenderTarget(mirrorRT); renderer.render(scene, mirrorCam); renderer.setRenderTarget(null);
  fx.visible = true; hide.forEach((o,i)=>o.visible=vis[i]);
}
